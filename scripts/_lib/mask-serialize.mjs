/**
 * Strict whitelist JSON serializers & recursive IPv4/IPv6 masking utilities.
 *
 * Guarantees:
 * - NEVER clones or passes through raw RDAP / upstream API objects.
 * - Explicitly cherry-picks only allowed output keys.
 * - When `mask: true`, recursively redacts all IPv4 and IPv6 literals across all strings and URLs
 *   (including `?ip=` query parameters, percent-encoded IPs, and path segments).
 */

import net from 'node:net';

const DEFAULT_DISCLAIMER = '仅反映网络层与公开登记信号，不构成服务可用性或合规承诺';

const IPV4_IN_TEXT_RE =
  /(?<![0-9.])(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}(?![0-9.])/g;

const IPV6_IN_TEXT_RE =
  /(?:\[)?(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){0,3}(?:\])?(?:%[0-9a-zA-Z_.-]+)?/g;

const URL_IN_TEXT_RE = /https?:\/\/[^\s<>"'`）】。，；]+/gi;

function expandIpv6ToHextets(raw) {
  let s = raw.trim().toLowerCase();
  if (s.startsWith('[') && s.endsWith(']')) s = s.slice(1, -1);
  const zoneIdx = s.indexOf('%');
  if (zoneIdx !== -1) s = s.slice(0, zoneIdx);

  if (s.includes('.')) {
    const lastColon = s.lastIndexOf(':');
    const v4 = s.slice(lastColon + 1);
    const parts = v4.split('.');
    if (parts.length !== 4) return null;
    const n0 = Number(parts[0]);
    const n1 = Number(parts[1]);
    const n2 = Number(parts[2]);
    const n3 = Number(parts[3]);
    const hi = ((n0 << 8) | n1).toString(16);
    const lo = ((n2 << 8) | n3).toString(16);
    s = `${s.slice(0, lastColon)}:${hi}:${lo}`;
  }

  const sides = s.split('::');
  if (sides.length > 2) return null;
  const left = sides[0] ? sides[0].split(':') : [];
  const right = sides.length === 2 && sides[1] ? sides[1].split(':') : [];
  const missing = sides.length === 2 ? 8 - (left.length + right.length) : 0;
  if (missing < 0) return null;
  const groups = [
    ...left,
    ...Array.from({ length: missing }, () => '0'),
    ...right,
  ];
  if (groups.length !== 8) return null;
  return groups.map((g) => Number.parseInt(g, 16).toString(16));
}

export function maskIp(ip) {
  if (!ip || typeof ip !== 'string') return 'unknown';
  let trimmed = ip.trim();
  const hasBrackets = trimmed.startsWith('[') && trimmed.endsWith(']');
  if (hasBrackets) trimmed = trimmed.slice(1, -1);
  const zoneIdx = trimmed.indexOf('%');
  if (zoneIdx !== -1) trimmed = trimmed.slice(0, zoneIdx);

  if (net.isIPv4(trimmed)) {
    const parts = trimmed.split('.');
    return `${parts[0]}.${parts[1]}.x.x`;
  }

  if (net.isIPv6(trimmed)) {
    const lower = trimmed.toLowerCase();
    // Handle IPv4-mapped IPv6 ::ffff:a.b.c.d
    if (lower.startsWith('::ffff:')) {
      const tail = lower.slice('::ffff:'.length);
      if (net.isIPv4(tail)) {
        const parts = tail.split('.');
        const masked = `::ffff:${parts[0]}.${parts[1]}.x.x`;
        return hasBrackets ? `[${masked}]` : masked;
      }
    }
    const groups = expandIpv6ToHextets(trimmed);
    if (!groups) return hasBrackets ? '[::xxxx]' : '::xxxx';
    if (groups[0] === '0' && groups[1] === '0') {
      return hasBrackets ? '[::xxxx]' : '::xxxx';
    }
    const masked = `${groups[0]}:${groups[1]}::xxxx`;
    return hasBrackets ? `[${masked}]` : masked;
  }

  return ip;
}

function maskUrlString(urlStr, knownIp) {
  // Strip trailing punctuation often attached in prose, preserve and re-attach.
  const trailingMatch = /[),.;!?]+$/.exec(urlStr);
  const suffix = trailingMatch ? trailingMatch[0] : '';
  const core = suffix ? urlStr.slice(0, -suffix.length) : urlStr;

  try {
    const parsed = new URL(core);

    for (const [k, v] of [...parsed.searchParams.entries()]) {
      const trimmedVal = v.trim();
      if (net.isIP(trimmedVal) !== 0) {
        parsed.searchParams.set(k, maskIp(trimmedVal));
      } else {
        parsed.searchParams.set(k, maskPlainTextIps(v, knownIp));
      }
    }

    const segments = parsed.pathname.split('/');
    parsed.pathname = segments
      .map((seg) => {
        if (!seg) return seg;
        let decoded = seg;
        try {
          decoded = decodeURIComponent(seg);
        } catch {
          // Keep raw segment if invalid escape
        }
        if (net.isIP(decoded) !== 0) {
          return maskIp(decoded);
        }
        return maskPlainTextIps(seg, knownIp);
      })
      .join('/');

    return `${parsed.toString()}${suffix}`;
  } catch {
    return `${maskPlainTextIps(core, knownIp)}${suffix}`;
  }
}

function maskPlainTextIps(text, knownIp) {
  let out = text;

  // Mask URL-encoded IPv6/IPv4 occurrences even outside full URLs (e.g., query fragments).
  out = out.replace(/ip=([^&\s"'<>]+)/gi, (full, rawVal) => {
    let decoded = rawVal;
    try {
      decoded = decodeURIComponent(rawVal);
    } catch {
      // ignore
    }
    if (net.isIP(decoded) !== 0) {
      return `ip=${maskIp(decoded)}`;
    }
    return full;
  });

  // Mask dotted IPv4 literals.
  out = out.replace(IPV4_IN_TEXT_RE, (match) => (net.isIPv4(match) ? maskIp(match) : match));

  // Mask hyphenated form of known IPv4 (e.g., PTR c-73-158-20-5 -> c-73-158-x-x).
  if (knownIp && net.isIPv4(knownIp)) {
    const octets = knownIp.trim().split('.');
    const hyphenated = octets.join('-');
    const maskedHyphenated = `${octets[0]}-${octets[1]}-x-x`;
    if (out.includes(hyphenated)) {
      out = out.split(hyphenated).join(maskedHyphenated);
    }
  }

  // Mask IPv6 literals (including bracketed / zone-suffixed / embedded-v4).
  out = out.replace(IPV6_IN_TEXT_RE, (match) => {
    const bare = match.replace(/^\[|\]$/g, '').split('%')[0];
    if (net.isIPv6(bare)) {
      return maskIp(match);
    }
    return match;
  });

  return out;
}

export function maskStringIps(text, options = {}) {
  if (typeof text !== 'string' || !text) return text;
  const knownIp = options.knownIp || null;

  // Step 1: replace URLs token-by-token so query params & path segments get URL-aware masking.
  const placeholders = [];
  const withPlaceholders = text.replace(URL_IN_TEXT_RE, (urlMatch) => {
    const maskedUrl = maskUrlString(urlMatch, knownIp);
    const token = `\u0000URL_${placeholders.length}\u0000`;
    placeholders.push(maskedUrl);
    return token;
  });

  // Step 2: mask any plain text IPs outside URLs.
  let out = maskPlainTextIps(withPlaceholders, knownIp);

  // Step 3: restore masked URLs.
  for (let i = 0; i < placeholders.length; i++) {
    out = out.replace(`\u0000URL_${i}\u0000`, placeholders[i]);
  }
  return out;
}

export function maskValueRecursive(value, options = {}) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return maskStringIps(value, options);
  }
  if (Array.isArray(value)) {
    return value.map((item) => maskValueRecursive(item, options));
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = maskValueRecursive(v, options);
    }
    return out;
  }
  return value;
}

function pickGateWhitelist(gate) {
  const evidence = [];
  if (typeof gate?.summary === 'string' && gate.summary.trim()) {
    evidence.push(gate.summary.trim());
  }
  if (Array.isArray(gate?.evidence)) {
    for (const item of gate.evidence) {
      if (typeof item === 'string' && item.trim() && !evidence.includes(item.trim())) {
        evidence.push(item.trim());
      }
    }
  }
  const tags = Array.isArray(gate?.tags)
    ? gate.tags.filter((t) => typeof t === 'string' && t.trim())
    : [];

  return {
    status: gate?.status === 'pass' || gate?.status === 'fail' ? gate.status : 'unknown',
    reasonCode: typeof gate?.reasonCode === 'string' ? gate.reasonCode : 'unknown',
    tags,
    evidence,
  };
}

/**
 * Strict whitelist output builder for `residential --json`.
 * Only outputs:
 * - verdict
 * - gates.{networkAttribution,prefixAttribution,registryContent,reverseDns}.{status,reasonCode,tags,evidence}
 * - reportUrl
 * - ruleVersion
 * - disclaimer
 */
export function buildResidentialJsonPayload(evaluation, options = {}) {
  const payload = {
    verdict: evaluation?.verdict || '无法确认',
    gates: {
      networkAttribution: pickGateWhitelist(evaluation?.gates?.networkAttribution),
      prefixAttribution: pickGateWhitelist(evaluation?.gates?.prefixAttribution),
      registryContent: pickGateWhitelist(evaluation?.gates?.registryContent),
      reverseDns: pickGateWhitelist(evaluation?.gates?.reverseDns),
    },
    reportUrl:
      typeof options.reportUrl === 'string' && options.reportUrl.trim()
        ? options.reportUrl.trim()
        : 'https://ipqc.cc/',
    ruleVersion:
      typeof options.ruleVersion === 'string' && options.ruleVersion.trim()
        ? options.ruleVersion.trim()
        : evaluation?.ruleBundleVersion || '2026.12.10-v1',
    disclaimer:
      typeof options.disclaimer === 'string' && options.disclaimer.trim()
        ? options.disclaimer.trim()
        : DEFAULT_DISCLAIMER,
  };

  if (options.mask) {
    return maskValueRecursive(payload, { knownIp: options.knownIp });
  }
  return payload;
}

function pickScoreBreakdownWhitelist(breakdown) {
  if (!Array.isArray(breakdown)) return [];
  return breakdown.map((item) => ({
    id: String(item?.id ?? ''),
    label: String(item?.label ?? ''),
    reason: String(item?.reason ?? ''),
    delta: typeof item?.delta === 'number' ? item.delta : 0,
    ...(typeof item?.cap === 'number' ? { cap: item.cap } : {}),
    source: String(item?.source ?? ''),
    severity: String(item?.severity ?? 'info'),
    category: String(item?.category ?? 'reputation'),
  }));
}

/**
 * Strict whitelist output builder for `purity --json`.
 */
export function buildPurityJsonPayload(apiData, options = {}) {
  const payload = apiData?.degraded
    ? {
        status: 'unavailable',
        ip: options.knownIp || apiData?.ip || null,
        error: String(apiData.error || '服务端暂不可用'),
        ...(typeof apiData.retryAfterSeconds === 'number'
          ? { retryAfterSeconds: apiData.retryAfterSeconds }
          : {}),
        reportUrl: apiData.reportUrl || 'https://ipqc.cc/',
        disclaimer: DEFAULT_DISCLAIMER,
      }
    : {
        ip: String(apiData?.ip ?? ''),
        version: apiData?.version === 6 ? 6 : 4,
        isPrivate: Boolean(apiData?.isPrivate),
        modelVersion: String(apiData?.modelVersion ?? apiData?.score?.modelVersion ?? 'v1.5'),
        score: {
          value: apiData?.score?.value ?? null,
          grade: String(apiData?.score?.grade ?? 'insufficient'),
          label: String(apiData?.score?.label ?? '证据不足'),
          riskScore: apiData?.score?.riskScore ?? null,
          riskLabel: String(apiData?.score?.riskLabel ?? '暂不评估'),
          verdict: String(apiData?.score?.verdict ?? '证据不足'),
          insufficientEvidence: Boolean(apiData?.score?.insufficientEvidence),
          appliedCap: apiData?.score?.appliedCap
            ? {
                cap: apiData.score.appliedCap.cap,
                reason: String(apiData.score.appliedCap.reason ?? ''),
              }
            : null,
          breakdown: pickScoreBreakdownWhitelist(apiData?.score?.breakdown),
        },
        ipType: String(apiData?.ipType ?? 'unknown'),
        ipTypeLabel: String(apiData?.ipTypeLabel ?? '未知类型'),
        ipTypeReasonCode: apiData?.ipTypeReasonCode ?? null,
        ipTypeEvidence: apiData?.ipTypeEvidence ?? null,
        asn: {
          asn: apiData?.asn?.asn ?? null,
          org: apiData?.asn?.org ?? null,
          country: apiData?.asn?.country ?? null,
        },
        geo: {
          primary: apiData?.geo?.primary
            ? {
                countryCode: apiData.geo.primary.countryCode ?? null,
                countryName: apiData.geo.primary.countryName ?? null,
                region: apiData.geo.primary.region ?? null,
                city: apiData.geo.primary.city ?? null,
              }
            : null,
        },
        nativeCheck: apiData?.nativeCheck
          ? {
              status: apiData.nativeCheck.status ?? 'unknown',
              label: apiData.nativeCheck.label ?? '无法判定',
              registeredCountry: apiData.nativeCheck.registeredCountry ?? null,
              locatedCountry: apiData.nativeCheck.locatedCountry ?? null,
              note: apiData.nativeCheck.note ?? '',
            }
          : null,
        neighbor: apiData?.neighbor
          ? {
              cidr24: apiData.neighbor.cidr24 ?? null,
              flaggedCount: apiData.neighbor.flaggedCount ?? 0,
              highConfidenceCount: apiData.neighbor.highConfidenceCount ?? 0,
              ratio: apiData.neighbor.ratio ?? 0,
              level: apiData.neighbor.level ?? 'unknown',
              summary: apiData.neighbor.summary ?? '',
            }
          : null,
        reportUrl: String(apiData?.reportUrl ?? 'https://ipqc.cc/'),
        disclaimer: String(apiData?.disclaimer ?? DEFAULT_DISCLAIMER),
      };

  if (options.mask) {
    return maskValueRecursive(payload, { knownIp: options.knownIp || payload.ip });
  }
  return payload;
}

function pickDnsblZoneWhitelist(zone) {
  return {
    zoneId: String(zone?.zoneId ?? ''),
    name: String(zone?.name ?? ''),
    category: String(zone?.category ?? ''),
    status: String(zone?.status ?? 'error'),
    ...(zone?.code ? { code: String(zone.code) } : {}),
    ...(Array.isArray(zone?.codes) ? { codes: zone.codes.map(String) } : {}),
    ...(zone?.meaning ? { meaning: String(zone.meaning) } : {}),
  };
}

function groupZones(zones, preGrouped) {
  const categories = ['mail_policy', 'attack', 'proxy_abuse', 'tor_exit'];
  const grouped = {
    mail_policy: [],
    attack: [],
    proxy_abuse: [],
    tor_exit: [],
  };

  if (preGrouped && typeof preGrouped === 'object') {
    for (const cat of categories) {
      if (Array.isArray(preGrouped[cat])) {
        grouped[cat] = preGrouped[cat].map(pickDnsblZoneWhitelist);
      }
    }
    return grouped;
  }

  for (const z of Array.isArray(zones) ? zones : []) {
    const cat = categories.includes(z?.category) ? z.category : 'attack';
    grouped[cat].push(pickDnsblZoneWhitelist(z));
  }
  return grouped;
}

function isLoopbackReturnCode(val) {
  return typeof val === 'string' && /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(val.trim());
}

function maskBlacklistRecursive(value, options) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return maskStringIps(value, options);
  if (Array.isArray(value)) return value.map((v) => maskBlacklistRecursive(v, options));
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === 'code' && isLoopbackReturnCode(v)) {
        out[k] = v;
      } else if (k === 'codes' && Array.isArray(v)) {
        out[k] = v.map((c) => (isLoopbackReturnCode(c) ? c : maskStringIps(String(c), options)));
      } else {
        out[k] = maskBlacklistRecursive(v, options);
      }
    }
    return out;
  }
  return value;
}

/**
 * Strict whitelist output builder for `blacklist --json`.
 */
export function buildBlacklistJsonPayload(apiData, options = {}) {
  const payload = apiData?.degraded
    ? {
        status: 'unavailable',
        ip: options.knownIp || apiData?.ip || null,
        error: String(apiData.error || '服务端暂不可用'),
        ...(typeof apiData.retryAfterSeconds === 'number'
          ? { retryAfterSeconds: apiData.retryAfterSeconds }
          : {}),
        reportUrl: apiData.reportUrl || 'https://ipqc.cc/',
        disclaimer: DEFAULT_DISCLAIMER,
      }
    : {
        ip: String(apiData?.ip ?? ''),
        version: apiData?.version === 6 ? 6 : 4,
        isPrivate: Boolean(apiData?.isPrivate),
        modelVersion: String(apiData?.modelVersion ?? 'v1.5'),
        dnsblParserVersion: Number(apiData?.dnsblParserVersion ?? 2),
        stats: {
          applicable: Number(apiData?.stats?.applicable ?? 0),
          succeeded: Number(apiData?.stats?.succeeded ?? 0),
          listed: Number(apiData?.stats?.listed ?? 0),
          failed: Number(apiData?.stats?.failed ?? 0),
        },
        grouped: groupZones(apiData?.zones, apiData?.grouped),
        offlineLists: {
          ipsumHits: Number(apiData?.offlineLists?.ipsumHits ?? 0),
          inBitwire: Boolean(apiData?.offlineLists?.inBitwire),
          inBitwireInbound: Boolean(apiData?.offlineLists?.inBitwireInbound),
          inSpamhausDrop: Boolean(apiData?.offlineLists?.inSpamhausDrop),
          inAsnDrop: Boolean(apiData?.offlineLists?.inAsnDrop),
          isTorExit: Boolean(apiData?.offlineLists?.isTorExit),
          isBotProxy: Boolean(apiData?.offlineLists?.isBotProxy),
        },
        blacklistHitCount: Number(apiData?.blacklistHitCount ?? 0),
        blacklistSummary: String(apiData?.blacklistSummary ?? ''),
        reportUrl: String(apiData?.reportUrl ?? 'https://ipqc.cc/'),
        disclaimer: String(apiData?.disclaimer ?? DEFAULT_DISCLAIMER),
      };

  if (options.mask) {
    return maskBlacklistRecursive(payload, { knownIp: options.knownIp || payload.ip });
  }
  return payload;
}
