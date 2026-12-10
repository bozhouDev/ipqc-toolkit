#!/usr/bin/env node
/**
 * Sync & verify curated residential rules and IANA RDAP Bootstrap routes
 * from the upstream `ipqc` TypeScript repository into `lib/rules-bundle.mjs`.
 *
 * Usage:
 *   node scripts/sync-from-ipqc.mjs [--check] [--ipqc-dir <path>]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TOOLKIT_ROOT = path.resolve(__dirname, '..');
const DEFAULT_IPQC_DIR = path.resolve(TOOLKIT_ROOT, '..', 'ipqc');
const OUTPUT_BUNDLE_PATH = path.join(TOOLKIT_ROOT, 'lib', 'rules-bundle.mjs');

/**
 * Extract the initializer expression for `export const <name>[: ...] = <expr>;`
 * by tracking string quotes, comments, and bracket depth.
 */
export function extractExportedConstExpression(source, constName) {
  const declRe = new RegExp(
    `export\\s+const\\s+${constName}\\b(?:\\s*:[^=]+)?\\s*=`,
    'm',
  );
  const match = declRe.exec(source);
  if (!match) {
    throw new Error(`Could not find exported constant: ${constName}`);
  }

  let i = match.index + match[0].length;
  const len = source.length;
  let parenDepth = 0;
  let bracketDepth = 0;
  let braceDepth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;
  let escaped = false;

  const startIdx = i;
  for (; i < len; i++) {
    const ch = source[i];
    const next = source[i + 1];

    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }
    if (inSingle) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inDouble = false;
      continue;
    }
    if (inTemplate) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '`') inTemplate = false;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i += 1;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '`') {
      inTemplate = true;
      continue;
    }

    if (ch === '(') parenDepth += 1;
    else if (ch === ')') parenDepth -= 1;
    else if (ch === '[') bracketDepth += 1;
    else if (ch === ']') bracketDepth -= 1;
    else if (ch === '{') braceDepth += 1;
    else if (ch === '}') braceDepth -= 1;
    else if (ch === ';' && parenDepth === 0 && bracketDepth === 0 && braceDepth === 0) {
      return source.slice(startIdx, i).trim();
    }
  }

  throw new Error(`Unterminated exported constant expression: ${constName}`);
}

function evalConstExpr(expr) {
  // Strip trailing `as const` if present outside quotes.
  const cleaned = expr.replace(/\s+as\s+const\s*$/, '');
  return vm.runInNewContext(`(${cleaned})`, Object.create(null), {
    timeout: 1000,
  });
}

export function loadUpstreamIpqcRules(ipqcDir = DEFAULT_IPQC_DIR) {
  const curatedPath = path.join(ipqcDir, 'src', 'lib', 'residential', 'curated-lists.ts');
  const rulesPath = path.join(ipqcDir, 'src', 'lib', 'residential', 'rules.ts');
  const rdapPath = path.join(ipqcDir, 'src', 'lib', 'datasets', 'rdap-bootstrap.ts');

  for (const p of [curatedPath, rulesPath, rdapPath]) {
    if (!fs.existsSync(p)) {
      throw new Error(`Missing upstream ipqc source file: ${p}`);
    }
  }

  const curatedSrc = fs.readFileSync(curatedPath, 'utf8');
  const rulesSrc = fs.readFileSync(rulesPath, 'utf8');
  const rdapSrc = fs.readFileSync(rdapPath, 'utf8');

  if (!/RULE_BUNDLE_VERSION/.test(rulesSrc)) {
    throw new Error('Upstream rules.ts does not reference/re-export RULE_BUNDLE_VERSION');
  }
  for (const requiredVerdict of ['真住宅', '不是住宅', '无法确认']) {
    if (!rulesSrc.includes(requiredVerdict)) {
      throw new Error(`Upstream rules.ts missing expected verdict "${requiredVerdict}"`);
    }
  }

  return {
    RULE_BUNDLE_VERSION: evalConstExpr(
      extractExportedConstExpression(curatedSrc, 'RULE_BUNDLE_VERSION'),
    ),
    CURATED_CLOUD_HOSTING_ORGS: evalConstExpr(
      extractExportedConstExpression(curatedSrc, 'CURATED_CLOUD_HOSTING_ORGS'),
    ),
    CURATED_IP_LEASING_ORGS: evalConstExpr(
      extractExportedConstExpression(curatedSrc, 'CURATED_IP_LEASING_ORGS'),
    ),
    CURATED_ISP_ORG_ALIASES: evalConstExpr(
      extractExportedConstExpression(curatedSrc, 'CURATED_ISP_ORG_ALIASES'),
    ),
    CURATED_HOSTING_KEYWORDS: evalConstExpr(
      extractExportedConstExpression(curatedSrc, 'CURATED_HOSTING_KEYWORDS'),
    ),
    CURATED_ACCESS_KEYWORDS: evalConstExpr(
      extractExportedConstExpression(curatedSrc, 'CURATED_ACCESS_KEYWORDS'),
    ),
    CURATED_STATIC_KEYWORDS: evalConstExpr(
      extractExportedConstExpression(curatedSrc, 'CURATED_STATIC_KEYWORDS'),
    ),
    CURATED_HOSTING_PTR_SUFFIXES: evalConstExpr(
      extractExportedConstExpression(curatedSrc, 'CURATED_HOSTING_PTR_SUFFIXES'),
    ),
    RDAP_BOOTSTRAP_VERSION: evalConstExpr(
      extractExportedConstExpression(rdapSrc, 'RDAP_BOOTSTRAP_VERSION'),
    ),
    RDAP_REGISTRY_BASE_URLS: evalConstExpr(
      extractExportedConstExpression(rdapSrc, 'RDAP_REGISTRY_BASE_URLS'),
    ),
    RDAP_IPV4_ROUTES: evalConstExpr(
      extractExportedConstExpression(rdapSrc, 'RDAP_IPV4_ROUTES'),
    ),
    RDAP_IPV6_ROUTES: evalConstExpr(
      extractExportedConstExpression(rdapSrc, 'RDAP_IPV6_ROUTES'),
    ),
  };
}

function serializeV6Routes(routes) {
  const lines = routes.map(([netInt, prefixLen, registry, cidr]) => {
    const hex = `0x${netInt.toString(16).padStart(32, '0')}n`;
    return `  [${hex}, ${prefixLen}, ${JSON.stringify(registry)}, ${JSON.stringify(cidr)}],`;
  });
  return `[\n${lines.join('\n')}\n]`;
}

export function renderRulesBundleSource(data) {
  return `/**
 * Synced rule bundle for ipqc-toolkit.
 * Generated from upstream ipqc curated-lists.ts & rdap-bootstrap.ts via scripts/sync-from-ipqc.mjs.
 * Do not edit rules manually; re-run \`node scripts/sync-from-ipqc.mjs\` after upstream changes.
 */

export const RULE_BUNDLE_VERSION = ${JSON.stringify(data.RULE_BUNDLE_VERSION)};

export const RDAP_BOOTSTRAP_VERSION = ${JSON.stringify(data.RDAP_BOOTSTRAP_VERSION)};

export const CURATED_CLOUD_HOSTING_ORGS = ${JSON.stringify(data.CURATED_CLOUD_HOSTING_ORGS, null, 2)};

export const CURATED_IP_LEASING_ORGS = ${JSON.stringify(data.CURATED_IP_LEASING_ORGS, null, 2)};

export const CURATED_ISP_ORG_ALIASES = ${JSON.stringify(data.CURATED_ISP_ORG_ALIASES, null, 2)};

export const CURATED_HOSTING_KEYWORDS = ${JSON.stringify(data.CURATED_HOSTING_KEYWORDS, null, 2)};

export const CURATED_ACCESS_KEYWORDS = ${JSON.stringify(data.CURATED_ACCESS_KEYWORDS, null, 2)};

export const CURATED_STATIC_KEYWORDS = ${JSON.stringify(data.CURATED_STATIC_KEYWORDS, null, 2)};

export const CURATED_HOSTING_PTR_SUFFIXES = ${JSON.stringify(data.CURATED_HOSTING_PTR_SUFFIXES, null, 2)};

export const RDAP_REGISTRY_BASE_URLS = ${JSON.stringify(data.RDAP_REGISTRY_BASE_URLS, null, 2)};

export const RDAP_IPV4_ROUTES = ${JSON.stringify(data.RDAP_IPV4_ROUTES, null, 2)};

export const RDAP_IPV6_ROUTES = ${serializeV6Routes(data.RDAP_IPV6_ROUTES)};

function normalizeDnsName(raw) {
  return String(raw || '').trim().toLowerCase().replace(/\\.+$/, '');
}

/**
 * Match domain suffix strictly on full DNS label boundaries (rejects substring spoofing).
 */
export function matchesDnsLabelSuffix(hostname, suffix) {
  const h = normalizeDnsName(hostname);
  const s = normalizeDnsName(suffix).replace(/^\\.+/, '');
  if (!h || !s || /\\s/.test(h) || /\\s/.test(s)) return false;
  return h === s || h.endsWith(\`.\${s}\`);
}

function escapeRegex(s) {
  return s.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
}

function normalizeUpperText(raw) {
  return raw.toUpperCase().replace(/\\s+/g, ' ').trim();
}

function matchesWholeBoundaryPhrase(text, phrase) {
  const haystack = normalizeUpperText(text);
  const needle = normalizeUpperText(phrase);
  if (!haystack || !needle) return false;
  const re = new RegExp(\`(?:^|[^A-Z0-9])\${escapeRegex(needle)}(?:$|[^A-Z0-9])\`);
  return re.test(haystack);
}

function matchCuratedOrgList(orgName, listType, entries) {
  if (!orgName || typeof orgName !== 'string' || !orgName.trim()) return null;
  for (const entry of entries) {
    if (entry.excludePatterns?.some((ex) => matchesWholeBoundaryPhrase(orgName, ex))) {
      continue;
    }
    if (entry.patterns.some((pat) => matchesWholeBoundaryPhrase(orgName, pat))) {
      return {
        list: listType,
        entry: entry.canonicalName,
        source: entry.source,
      };
    }
  }
  return null;
}

export function matchCuratedCloudHostingOrg(orgName) {
  return matchCuratedOrgList(orgName, 'cloud_hosting', CURATED_CLOUD_HOSTING_ORGS);
}

export function matchCuratedIpLeasingOrg(orgName) {
  return matchCuratedOrgList(orgName, 'ip_leasing', CURATED_IP_LEASING_ORGS);
}

export function matchCuratedRegistryOrg(orgName) {
  return matchCuratedCloudHostingOrg(orgName) ?? matchCuratedIpLeasingOrg(orgName);
}

const LEGAL_SUFFIX_RE =
  /(?:^|\\s)(?:incorporated|corporation|communications|telecomunicaciones|limited|company|pjsc|gmbh|corp|inc|llc|l l c|ltd|plc|sas|pte|jsc|ag|sa|s a|bv|b v|nv|co|lp|llp|ab|oy|as|a s|kk)$/;

export function normalizeOrgNameForComparison(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw
    .normalize('NFKD')
    .replace(/[\\u0300-\\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' & ')
    .replace(/[.,/\\\\()[\\]{}"'\`\\-_:;]+/g, ' ')
    .replace(/\\s+/g, ' ')
    .trim();

  for (let i = 0; i < 4; i++) {
    const next = s.replace(LEGAL_SUFFIX_RE, '').trim();
    if (next === s || !next) break;
    s = next;
  }
  return s;
}

const NORMALIZED_ALIAS_GROUPS = CURATED_ISP_ORG_ALIASES.map((group) => ({
  group,
  normalizedAliases: Array.from(
    new Set(
      group.aliases
        .map((a) => normalizeOrgNameForComparison(a))
        .filter(Boolean),
    ),
  ),
}));

function matchAliasGroup(normOrg) {
  if (!normOrg) return null;
  for (const item of NORMALIZED_ALIAS_GROUPS) {
    if (item.normalizedAliases.includes(normOrg)) {
      return item.group;
    }
  }
  return null;
}

export function areSameIspOrg(asnOrg, registrantOrg) {
  const normAsn = normalizeOrgNameForComparison(asnOrg);
  const normReg = normalizeOrgNameForComparison(registrantOrg);
  if (!normAsn || !normReg) {
    return { matched: false, via: null };
  }

  const asnGroup = matchAliasGroup(normAsn);
  const regGroup = matchAliasGroup(normReg);
  if (asnGroup && regGroup && asnGroup.id === regGroup.id) {
    return {
      matched: true,
      via: 'alias_table',
      canonicalName: asnGroup.canonicalName,
      source: asnGroup.source,
    };
  }

  if (normAsn === normReg) {
    return {
      matched: true,
      via: 'normalized_exact',
    };
  }

  return { matched: false, via: null };
}

function collectKeywordHits(text, specs) {
  const hits = [];
  for (const spec of specs) {
    if (matchesWholeBoundaryPhrase(text, spec.keyword) && !hits.includes(spec.keyword)) {
      hits.push(spec.keyword);
    }
  }
  return hits;
}

export function extractRegistryKeywordTags(...texts) {
  const combined = texts
    .filter((t) => typeof t === 'string' && t.trim().length > 0)
    .join(' ');
  if (!combined) {
    return { hosting: [], access: [], static: [] };
  }
  return {
    hosting: collectKeywordHits(combined, CURATED_HOSTING_KEYWORDS),
    access: collectKeywordHits(combined, CURATED_ACCESS_KEYWORDS),
    static: collectKeywordHits(combined, CURATED_STATIC_KEYWORDS),
  };
}

export function mergeRegistryKeywordTags(...tagSets) {
  const hosting = new Set();
  const access = new Set();
  const staticSet = new Set();
  for (const t of tagSets) {
    if (!t) continue;
    for (const k of t.hosting ?? []) if (k) hosting.add(k);
    for (const k of t.access ?? []) if (k) access.add(k);
    for (const k of t.static ?? []) if (k) staticSet.add(k);
  }
  return {
    hosting: [...hosting],
    access: [...access],
    static: [...staticSet],
  };
}

export function matchCuratedHostingPtrSuffix(hostname) {
  if (!hostname || typeof hostname !== 'string' || !hostname.trim()) return null;
  for (const item of CURATED_HOSTING_PTR_SUFFIXES) {
    if (matchesDnsLabelSuffix(hostname, item.suffix)) {
      return item;
    }
  }
  return null;
}

export function buildOfficialRegistryUrl(registry, ip) {
  const trimmed = typeof ip === 'string' ? ip.trim() : '';
  const encoded = trimmed ? encodeURIComponent(trimmed) : '';
  switch (registry) {
    case 'arin':
      return encoded
        ? \`https://search.arin.net/rdap/?query=\${encoded}\`
        : 'https://search.arin.net/rdap/';
    case 'ripe':
      return encoded
        ? \`https://apps.db.ripe.net/db-web-ui/query?searchtext=\${encoded}\`
        : 'https://apps.db.ripe.net/db-web-ui/query';
    case 'apnic':
      return encoded
        ? \`https://wq.apnic.net/static/search.html?query=\${encoded}\`
        : 'https://wq.apnic.net/static/search.html';
    case 'lacnic':
      return encoded
        ? \`https://rdap.lacnic.net/rdap/ip/\${encoded}\`
        : 'https://query.milacnic.lacnic.net/';
    case 'afrinic':
      return encoded
        ? \`https://afrinic.net/whois?searchtext=\${encoded}\`
        : 'https://afrinic.net/whois';
    case 'registro_br':
      return encoded
        ? \`https://rdap.registro.br/ip/\${encoded}\`
        : 'https://registro.br/tecnologia/ferramentas/whois/';
    default:
      return 'https://ipqc.cc/methodology';
  }
}

export function buildAllOfficialRegistryUrls(ip) {
  return {
    arin: buildOfficialRegistryUrl('arin', ip),
    ripe: buildOfficialRegistryUrl('ripe', ip),
    apnic: buildOfficialRegistryUrl('apnic', ip),
    lacnic: buildOfficialRegistryUrl('lacnic', ip),
    afrinic: buildOfficialRegistryUrl('afrinic', ip),
    registro_br: buildOfficialRegistryUrl('registro_br', ip),
  };
}

export function buildRdapIpQueryUrl(baseUrl, ip) {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : \`\${baseUrl}/\`;
  return \`\${normalizedBase}ip/\${encodeURIComponent(ip.trim())}\`;
}

const IPV4_RE = /^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$/;

function parseIpv4Int(raw) {
  const m = IPV4_RE.exec(raw);
  if (!m) return null;
  for (let i = 1; i <= 4; i++) {
    if (m[i].length > 1 && m[i].startsWith('0')) return null;
  }
  const a = Number(m[1]);
  const b = Number(m[2]);
  const c = Number(m[3]);
  const d = Number(m[4]);
  if (a > 255 || b > 255 || c > 255 || d > 255) return null;
  return (((a << 24) >>> 0) + (b << 16) + (c << 8) + d) >>> 0;
}

function intToIpv4(n) {
  const u = n >>> 0;
  return \`\${(u >>> 24) & 255}.\${(u >>> 16) & 255}.\${(u >>> 8) & 255}.\${u & 255}\`;
}

export function isNonRoutableIpv4Int(u) {
  const a = (u >>> 24) & 255;
  const b = (u >>> 16) & 255;
  const c = (u >>> 8) & 255;
  if (a === 0) return true;
  if (a === 10) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && c === 0) return true;
  if (a === 192 && b === 0 && c === 2) return true;
  if (a === 192 && b === 88 && c === 99) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  if (a >= 224) return true;
  return false;
}

function parseIpv6BigInt(raw) {
  let s = raw.trim().toLowerCase();
  if (s.startsWith('[') && s.endsWith(']')) s = s.slice(1, -1);
  const zoneIdx = s.indexOf('%');
  if (zoneIdx !== -1) s = s.slice(0, zoneIdx);
  if (!s.includes(':')) return null;

  if (s.includes('.')) {
    const lastColon = s.lastIndexOf(':');
    const v4Int = parseIpv4Int(s.slice(lastColon + 1));
    if (v4Int === null) return null;
    const hi16 = ((v4Int >>> 16) & 0xffff).toString(16);
    const lo16 = (v4Int & 0xffff).toString(16);
    s = \`\${s.slice(0, lastColon)}:\${hi16}:\${lo16}\`;
  }

  const parts = s.split('::');
  if (parts.length > 2) return null;
  const left = parts[0] ? parts[0].split(':') : [];
  const right = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
  const total = left.length + right.length;
  if (parts.length === 1 && total !== 8) return null;
  if (parts.length === 2 && total > 7) return null;

  const missing = parts.length === 2 ? 8 - total : 0;
  const groups = [
    ...left,
    ...Array.from({ length: missing }, () => '0'),
    ...right,
  ];
  if (groups.length !== 8) return null;

  let val = 0n;
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    val = (val << 16n) | BigInt(Number.parseInt(g, 16));
  }
  return val;
}

export function isNonRoutableIpv6BigInt(val) {
  if (val === 0n || val === 1n) return true;
  const first16 = Number((val >> 112n) & 0xffffn);
  const second16 = Number((val >> 96n) & 0xffffn);
  if ((first16 & 0xfe00) === 0xfc00) return true;
  if ((first16 & 0xffc0) === 0xfe80) return true;
  if ((first16 & 0xffc0) === 0xfec0) return true;
  if ((first16 & 0xff00) === 0xff00) return true;
  if (first16 === 0x2001 && second16 === 0x0db8) return true;
  if (first16 === 0x0100 && second16 === 0x0000 && (val >> 64n) === 0x0100000000000000n) {
    return true;
  }
  return false;
}

export function isPrivateOrReservedIp(ip) {
  if (!ip || typeof ip !== 'string') return false;
  const trimmed = ip.trim();
  const v4 = parseIpv4Int(trimmed);
  if (v4 !== null) return isNonRoutableIpv4Int(v4);
  const v6 = parseIpv6BigInt(trimmed);
  if (v6 !== null) {
    if ((v6 >> 32n) === 0xffffn) {
      return isNonRoutableIpv4Int(Number(v6 & 0xffffffffn) >>> 0);
    }
    return isNonRoutableIpv6BigInt(v6);
  }
  return false;
}

function resolveIpv4(ipInt, displayIp) {
  if (isNonRoutableIpv4Int(ipInt)) return null;
  let best = null;
  for (let i = 0; i < RDAP_IPV4_ROUTES.length; i++) {
    const route = RDAP_IPV4_ROUTES[i];
    const prefixLen = route[1];
    if (best && prefixLen <= best[1]) break;
    const matched =
      prefixLen === 0
        ? true
        : ((ipInt ^ route[0]) >>> (32 - prefixLen)) === 0;
    if (matched) {
      best = route;
      break;
    }
  }
  if (!best) return null;
  const registry = best[2];
  return {
    registry,
    rdapBaseUrls: [...RDAP_REGISTRY_BASE_URLS[registry]],
    officialUrl: buildOfficialRegistryUrl(registry, displayIp),
    matchedPrefix: best[3],
    prefixLength: best[1],
  };
}

function resolveIpv6(val, displayIp) {
  if (isNonRoutableIpv6BigInt(val)) return null;
  let best = null;
  for (let i = 0; i < RDAP_IPV6_ROUTES.length; i++) {
    const route = RDAP_IPV6_ROUTES[i];
    const prefixLen = route[1];
    if (best && prefixLen <= best[1]) break;
    const shift = BigInt(128 - prefixLen);
    const matched = prefixLen === 0 ? true : (val >> shift) === (route[0] >> shift);
    if (matched) {
      best = route;
      break;
    }
  }
  if (!best) return null;
  const registry = best[2];
  return {
    registry,
    rdapBaseUrls: [...RDAP_REGISTRY_BASE_URLS[registry]],
    officialUrl: buildOfficialRegistryUrl(registry, displayIp),
    matchedPrefix: best[3],
    prefixLength: best[1],
  };
}

export function resolveRdapRegistry(ip) {
  if (!ip || typeof ip !== 'string') return null;
  const trimmed = ip.trim();
  if (!trimmed || trimmed.length > 64) return null;

  const v4Int = parseIpv4Int(trimmed);
  if (v4Int !== null) {
    return resolveIpv4(v4Int, intToIpv4(v4Int));
  }

  const v6Val = parseIpv6BigInt(trimmed);
  if (v6Val === null) return null;

  if ((v6Val >> 32n) === 0xffffn) {
    const unwrapped = Number(v6Val & 0xffffffffn) >>> 0;
    return resolveIpv4(unwrapped, intToIpv4(unwrapped));
  }

  return resolveIpv6(v6Val, trimmed);
}
`;
}

function deepEqualWithBigInt(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqualWithBigInt(a[i], b[i])) return false;
    }
    return true;
  }
  if (typeof a === 'object') {
    const keysA = Object.keys(a).sort();
    const keysB = Object.keys(b).sort();
    if (!deepEqualWithBigInt(keysA, keysB)) return false;
    for (const k of keysA) {
      if (!deepEqualWithBigInt(a[k], b[k])) return false;
    }
    return true;
  }
  return false;
}

export async function checkBundleAgainstIpqc(ipqcDir = DEFAULT_IPQC_DIR) {
  const upstream = loadUpstreamIpqcRules(ipqcDir);
  if (!fs.existsSync(OUTPUT_BUNDLE_PATH)) {
    return {
      ok: false,
      mismatches: [`Missing ${OUTPUT_BUNDLE_PATH}`],
      upstream,
    };
  }
  const bundleMod = await import(`${pathToFileURL(OUTPUT_BUNDLE_PATH).href}?t=${Date.now()}`);
  const keys = Object.keys(upstream);
  const mismatches = [];
  for (const key of keys) {
    if (!deepEqualWithBigInt(bundleMod[key], upstream[key])) {
      mismatches.push(key);
    }
  }
  return {
    ok: mismatches.length === 0,
    mismatches,
    ruleBundleVersion: bundleMod.RULE_BUNDLE_VERSION,
    rdapBootstrapVersion: bundleMod.RDAP_BOOTSTRAP_VERSION,
  };
}

function parseCliArgs(argv) {
  let check = false;
  let ipqcDir = process.env.IPQC_REPO_DIR || DEFAULT_IPQC_DIR;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--check') check = true;
    else if (arg === '--ipqc-dir') ipqcDir = path.resolve(argv[++i] || '');
    else if (arg.startsWith('--ipqc-dir=')) ipqcDir = path.resolve(arg.split('=', 2)[1]);
    else if (arg === '-h' || arg === '--help') {
      console.log('Usage: node scripts/sync-from-ipqc.mjs [--check] [--ipqc-dir <path>]');
      process.exit(0);
    } else {
      console.error(`Unknown option: ${arg}`);
      process.exit(1);
    }
  }
  return { check, ipqcDir };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const { check, ipqcDir } = parseCliArgs(process.argv.slice(2));
  try {
    if (check) {
      const res = await checkBundleAgainstIpqc(ipqcDir);
      if (!res.ok) {
        console.error(
          `[sync-from-ipqc] Mismatch detected against ${ipqcDir}: ${res.mismatches.join(', ')}`,
        );
        process.exit(1);
      }
      console.log(
        `[sync-from-ipqc] OK: ruleBundleVersion=${res.ruleBundleVersion}, rdapBootstrapVersion=${res.rdapBootstrapVersion}`,
      );
    } else {
      const data = loadUpstreamIpqcRules(ipqcDir);
      fs.mkdirSync(path.dirname(OUTPUT_BUNDLE_PATH), { recursive: true });
      fs.writeFileSync(OUTPUT_BUNDLE_PATH, renderRulesBundleSource(data), 'utf8');
      console.log(
        `[sync-from-ipqc] Synced ${OUTPUT_BUNDLE_PATH} (ruleBundleVersion=${data.RULE_BUNDLE_VERSION}, rdapBootstrapVersion=${data.RDAP_BOOTSTRAP_VERSION})`,
      );
    }
  } catch (err) {
    console.error(`[sync-from-ipqc] Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
