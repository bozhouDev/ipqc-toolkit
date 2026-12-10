/**
 * Client-local direct RIR RDAP lookup for ipqc-toolkit.
 *
 * - Enables all 5 RIRs via IANA RDAP Bootstrap (ARIN, RIPE, APNIC, LACNIC -> registro.br 307, AFRINIC).
 * - Enforces HTTP 429 Retry-After parsing and in-process cooldown respect.
 * - Uses a 4000ms default timeout (never truncates 100KB+ responses).
 * - Strips all personal entities, contacts, addresses, full vCards, raw remarks, notices, and raw JSON.
 */

import net from 'node:net';
import {
  buildOfficialRegistryUrl,
  buildRdapIpQueryUrl,
  extractRegistryKeywordTags,
  isPrivateOrReservedIp,
  matchCuratedCloudHostingOrg,
  matchCuratedIpLeasingOrg,
  resolveRdapRegistry,
} from './rules-bundle.mjs';

export const DEFAULT_RDAP_TIMEOUT_MS = 4000;
const MAX_REDIRECTS = 3;
const DEFAULT_RETRY_AFTER_SECONDS = 60;

const sharedRateLimitUntil = new Map();

const REGISTRY_SOURCE_LABELS = {
  arin: 'ARIN RDAP',
  ripe: 'RIPE RDAP',
  apnic: 'APNIC RDAP',
  lacnic: 'LACNIC RDAP',
  afrinic: 'AFRINIC RDAP',
  registro_br: 'Registro.br RDAP',
};

export function clearRdapCooldowns(cooldownMap = sharedRateLimitUntil) {
  cooldownMap.clear();
}

/**
 * Parse HTTP Retry-After header (delta-seconds or HTTP-date).
 * Returns integer seconds >= 1, or null if header is missing/invalid.
 */
export function parseRetryAfterSeconds(headerValue, nowMs = Date.now()) {
  if (!headerValue || typeof headerValue !== 'string') return null;
  const trimmed = headerValue.trim();
  if (!trimmed) return null;

  if (/^\d+$/.test(trimmed)) {
    const sec = Number.parseInt(trimmed, 10);
    return Number.isFinite(sec) ? Math.max(1, sec) : null;
  }

  const parsedMs = Date.parse(trimmed);
  if (Number.isFinite(parsedMs)) {
    const diffSec = Math.ceil((parsedMs - nowMs) / 1000);
    return Math.max(1, diffSec);
  }

  return null;
}

function getHeader(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === 'function') {
    return headers.get(name);
  }
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) {
      return Array.isArray(v) ? v[0] : String(v);
    }
  }
  return null;
}

function detectRegistryFromUrl(urlStr, fallbackRegistry) {
  try {
    const host = new URL(urlStr).hostname.toLowerCase();
    if (host === 'rdap.registro.br' || host.endsWith('.registro.br')) return 'registro_br';
    if (host.includes('arin.net')) return 'arin';
    if (host.includes('ripe.net')) return 'ripe';
    if (host.includes('apnic.net')) return 'apnic';
    if (host.includes('lacnic.net')) return 'lacnic';
    if (host.includes('afrinic.net')) return 'afrinic';
  } catch {
    // Ignore malformed URLs
  }
  return fallbackRegistry;
}

function parseVcardOrgRegistrant(entity) {
  if (!entity || typeof entity !== 'object') return null;
  const roles = Array.isArray(entity.roles)
    ? entity.roles.map((r) => String(r).toLowerCase())
    : [];
  if (!roles.includes('registrant')) return null;

  const vcard = entity.vcardArray;
  if (!Array.isArray(vcard) || vcard[0] !== 'vcard' || !Array.isArray(vcard[1])) {
    return null;
  }

  let kind = null;
  let fn = null;
  let org = null;
  for (const prop of vcard[1]) {
    if (!Array.isArray(prop) || prop.length < 4) continue;
    const key = String(prop[0] || '').toLowerCase();
    const val = prop[3];
    if (key === 'kind' && typeof val === 'string') {
      kind = val.trim().toLowerCase();
    } else if (key === 'fn' && typeof val === 'string' && val.trim()) {
      fn = val.trim();
    } else if (key === 'org') {
      if (typeof val === 'string' && val.trim()) {
        org = val.trim();
      } else if (Array.isArray(val) && typeof val[0] === 'string' && val[0].trim()) {
        org = val[0].trim();
      }
    }
  }

  // Strictly reject individual / group entities (e.g., RIPE mntner kind=individual)
  if (kind !== 'org') return null;
  const orgName = fn || org;
  if (!orgName) return null;

  return {
    name: orgName,
    handle: typeof entity.handle === 'string' ? entity.handle.trim() : '',
  };
}

function extractRemarksTextForDerivation(remarks) {
  if (!Array.isArray(remarks)) return [];
  const out = [];
  for (const r of remarks) {
    if (!r || typeof r !== 'object') continue;
    if (typeof r.title === 'string' && r.title.trim()) {
      out.push(r.title.trim());
    }
    if (Array.isArray(r.description)) {
      for (const line of r.description) {
        if (typeof line === 'string' && line.trim()) {
          out.push(line.trim());
        }
      }
    }
  }
  return out;
}

function detectRwhoisHint(rdapJson) {
  const RWHOIS_RE = /\brwhois\b|rwhois[.:/]/i;
  if (typeof rdapJson.port43 === 'string' && RWHOIS_RE.test(rdapJson.port43)) {
    return true;
  }
  if (Array.isArray(rdapJson.links)) {
    for (const link of rdapJson.links) {
      if (!link || typeof link !== 'object') continue;
      if (
        (typeof link.href === 'string' && RWHOIS_RE.test(link.href)) ||
        (typeof link.title === 'string' && RWHOIS_RE.test(link.title))
      ) {
        return true;
      }
    }
  }
  for (const text of extractRemarksTextForDerivation(rdapJson.remarks)) {
    if (RWHOIS_RE.test(text)) return true;
  }
  if (Array.isArray(rdapJson.entities)) {
    for (const ent of rdapJson.entities) {
      if (!ent || typeof ent !== 'object') continue;
      if (typeof ent.port43 === 'string' && RWHOIS_RE.test(ent.port43)) {
        return true;
      }
      for (const text of extractRemarksTextForDerivation(ent.remarks)) {
        if (RWHOIS_RE.test(text)) return true;
      }
    }
  }
  return false;
}

/**
 * Extract ONLY sanitized derived fields from raw RDAP JSON.
 * Never retains personal entities, contact details, raw vCards, notices, remarks text, or raw JSON.
 */
export function sanitizeRdapPayload(rdapJson, effectiveRegistry, ip) {
  if (!rdapJson || typeof rdapJson !== 'object' || Array.isArray(rdapJson)) {
    throw new Error('Invalid RDAP JSON payload');
  }

  const handle =
    typeof rdapJson.handle === 'string' && rdapJson.handle.trim()
      ? rdapJson.handle.trim()
      : null;
  const name =
    typeof rdapJson.name === 'string' && rdapJson.name.trim()
      ? rdapJson.name.trim()
      : null;
  const rawType =
    typeof rdapJson.type === 'string' && rdapJson.type.trim()
      ? rdapJson.type.trim()
      : null;
  const rdapStatus = Array.isArray(rdapJson.status)
    ? rdapJson.status.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim())
    : [];

  const start =
    typeof rdapJson.startAddress === 'string' && rdapJson.startAddress.trim()
      ? rdapJson.startAddress.trim()
      : null;
  const end =
    typeof rdapJson.endAddress === 'string' && rdapJson.endAddress.trim()
      ? rdapJson.endAddress.trim()
      : null;
  const range = start && end ? { start, end } : null;

  let directRegistrant = null;
  if (Array.isArray(rdapJson.entities)) {
    for (const ent of rdapJson.entities) {
      const parsed = parseVcardOrgRegistrant(ent);
      if (parsed) {
        directRegistrant = {
          name: parsed.name,
          handle: parsed.handle,
          source: REGISTRY_SOURCE_LABELS[effectiveRegistry] || 'RIR RDAP',
        };
        break;
      }
    }
  }

  const curatedMatch = directRegistrant
    ? matchCuratedCloudHostingOrg(directRegistrant.name) ??
      matchCuratedIpLeasingOrg(directRegistrant.name)
    : null;

  // Derive keyword tags strictly in memory; raw remarks text is never retained.
  const remarksStrings = extractRemarksTextForDerivation(rdapJson.remarks);
  const keywordTags = extractRegistryKeywordTags(name, ...remarksStrings);
  const rwhoisHint = detectRwhoisHint(rdapJson);

  return {
    registry: effectiveRegistry,
    status: 'ok',
    handle,
    name,
    rawType,
    rdapStatus,
    range,
    directRegistrant,
    curatedMatch,
    keywordTags,
    rwhoisHint,
    officialUrl: buildOfficialRegistryUrl(effectiveRegistry, ip),
  };
}

function makeEmptyRegistryResult(overrides) {
  return {
    registry: 'unknown',
    status: 'unsupported',
    handle: null,
    name: null,
    rawType: null,
    rdapStatus: [],
    range: null,
    directRegistrant: null,
    curatedMatch: null,
    keywordTags: { hosting: [], access: [], static: [] },
    rwhoisHint: false,
    officialUrl: '',
    ...overrides,
  };
}

/**
 * Perform client-local direct RIR RDAP lookup for a single IPv4/IPv6 address.
 */
export async function lookupLocalRdap(ip, options = {}) {
  const trimmedIp = typeof ip === 'string' ? ip.trim() : '';
  if (!trimmedIp || net.isIP(trimmedIp) === 0 || isPrivateOrReservedIp(trimmedIp)) {
    return makeEmptyRegistryResult({
      registry: 'unknown',
      status: 'unsupported',
      reason: '内网、保留或无效 IP 地址，不发起注册局 RDAP 查询',
    });
  }

  const resolution = resolveRdapRegistry(trimmedIp);
  if (!resolution || !resolution.rdapBaseUrls?.length) {
    return makeEmptyRegistryResult({
      registry: 'unknown',
      status: 'unsupported',
      reason: '未在 IANA RDAP Bootstrap 路由表中匹配到对应注册局',
    });
  }

  const nowFn = options.nowFn || Date.now;
  const cooldownMap = options.cooldownMap || sharedRateLimitUntil;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const timeoutMs =
    typeof options.timeoutMs === 'number' && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_RDAP_TIMEOUT_MS;

  const baseRegistry = resolution.registry;
  const defaultOfficialUrl = resolution.officialUrl;

  const activeCooldownUntil = cooldownMap.get(baseRegistry) || 0;
  const now = nowFn();
  if (activeCooldownUntil > now) {
    const remainingSec = Math.max(1, Math.ceil((activeCooldownUntil - now) / 1000));
    return makeEmptyRegistryResult({
      registry: baseRegistry,
      status: 'unavailable',
      officialUrl: defaultOfficialUrl,
      rateLimited: true,
      retryAfterSeconds: remainingSec,
      reason: `注册局(${baseRegistry.toUpperCase()}) 处于 HTTP 429 冷却期，请等待 ${remainingSec}s 后再试`,
    });
  }

  const initialBaseUrl =
    options.baseUrlOverrides?.[baseRegistry] || resolution.rdapBaseUrls[0];
  let currentUrl = buildRdapIpQueryUrl(initialBaseUrl, trimmedIp);
  let effectiveRegistry = baseRegistry;

  const controller = new AbortController();
  const externalSignal = options.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let response = null;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      effectiveRegistry = detectRegistryFromUrl(currentUrl, effectiveRegistry);

      const hopCooldownUntil = cooldownMap.get(effectiveRegistry) || 0;
      const hopNow = nowFn();
      if (hopCooldownUntil > hopNow) {
        const remainingSec = Math.max(1, Math.ceil((hopCooldownUntil - hopNow) / 1000));
        return makeEmptyRegistryResult({
          registry: effectiveRegistry,
          status: 'unavailable',
          officialUrl: buildOfficialRegistryUrl(effectiveRegistry, trimmedIp),
          rateLimited: true,
          retryAfterSeconds: remainingSec,
          reason: `注册局(${effectiveRegistry}) 处于 HTTP 429 冷却期，请等待 ${remainingSec}s 后再试`,
        });
      }

      response = await fetchImpl(currentUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/rdap+json, application/json',
          ...(options.userAgent ? { 'User-Agent': options.userAgent } : {}),
        },
        redirect: 'manual',
        signal: controller.signal,
      });

      if (response.url) {
        effectiveRegistry = detectRegistryFromUrl(response.url, effectiveRegistry);
      }

      if (response.status >= 300 && response.status < 400) {
        const location = getHeader(response.headers, 'location');
        if (!location) {
          return makeEmptyRegistryResult({
            registry: effectiveRegistry,
            status: 'unavailable',
            officialUrl: buildOfficialRegistryUrl(effectiveRegistry, trimmedIp),
            reason: `注册局返回重定向 HTTP ${response.status} 但缺少 Location`,
          });
        }
        const nextUrl = new URL(location, currentUrl);
        if (nextUrl.protocol !== 'https:' && nextUrl.protocol !== 'http:') {
          return makeEmptyRegistryResult({
            registry: effectiveRegistry,
            status: 'unavailable',
            officialUrl: buildOfficialRegistryUrl(effectiveRegistry, trimmedIp),
            reason: `拒绝非 HTTP(S) 重定向协议：${nextUrl.protocol}`,
          });
        }
        currentUrl = nextUrl.toString();
        effectiveRegistry = detectRegistryFromUrl(currentUrl, effectiveRegistry);
        continue;
      }

      break;
    }

    const officialUrl = buildOfficialRegistryUrl(effectiveRegistry, trimmedIp);

    if (!response) {
      return makeEmptyRegistryResult({
        registry: effectiveRegistry,
        status: 'unavailable',
        officialUrl,
        reason: '未收到注册局 RDAP 响应',
      });
    }

    if (response.status === 429) {
      const retryHeader = getHeader(response.headers, 'retry-after');
      const retryAfterSeconds =
        parseRetryAfterSeconds(retryHeader, nowFn()) ?? DEFAULT_RETRY_AFTER_SECONDS;
      const untilMs = nowFn() + retryAfterSeconds * 1000;
      cooldownMap.set(effectiveRegistry, untilMs);
      cooldownMap.set(baseRegistry, untilMs);
      return makeEmptyRegistryResult({
        registry: effectiveRegistry,
        status: 'unavailable',
        officialUrl,
        rateLimited: true,
        retryAfterSeconds,
        reason: `注册局返回 HTTP 429 限流（Retry-After: ${retryAfterSeconds}s）`,
      });
    }

    if (response.status < 200 || response.status >= 300) {
      return makeEmptyRegistryResult({
        registry: effectiveRegistry,
        status: 'unavailable',
        officialUrl,
        reason: `注册局 RDAP 返回 HTTP ${response.status}`,
      });
    }

    // Read complete body without truncating 100KB+ responses (e.g., LACNIC 92.8KB+ blocks).
    const rawText = await response.text();
    const parsed = JSON.parse(rawText);
    return sanitizeRdapPayload(parsed, effectiveRegistry, trimmedIp);
  } catch (err) {
    const officialUrl = buildOfficialRegistryUrl(effectiveRegistry, trimmedIp);
    const isTimeout = err?.name === 'AbortError' || /abort|timeout/i.test(String(err?.message || ''));
    return makeEmptyRegistryResult({
      registry: effectiveRegistry,
      status: 'unavailable',
      officialUrl,
      reason: isTimeout
        ? `注册局 RDAP 查询超时（>${timeoutMs}ms）`
        : `注册局 RDAP 查询失败：${err instanceof Error ? err.message : String(err)}`,
    });
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}
