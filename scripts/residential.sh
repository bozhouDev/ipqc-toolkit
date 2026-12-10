#!/usr/bin/env bash
# ipqc-toolkit curl edition: residential (真住宅判定)
set -eu

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TOOLKIT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
# shellcheck source=./_common.sh
. "$SCRIPT_DIR/_common.sh"

parse_common_args "$@" || exit 1

if [ "$OPT_HELP" -eq 1 ]; then
  cat <<EOF
ipqc-toolkit residential v${TOOLKIT_VERSION} (curl) — 真住宅判定（4 关核验）
Usage:
  bash scripts/residential.sh [ip] [--json] [--mask] [--open] [--api-base <url>] [--timeout <ms>]
EOF
  exit 0
fi

if [ "$OPT_VERSION" -eq 1 ]; then
  printf "%s\n" "$TOOLKIT_VERSION"
  exit 0
fi

AGENT="$(detect_agent)"
UA="ipqc-toolkit/${TOOLKIT_VERSION} (tool=residential; agent=${AGENT})"

TMP_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

API_HDR="$TMP_DIR/api.hdr"
API_BODY="$TMP_DIR/api.body"
RDAP_HDR="$TMP_DIR/rdap.hdr"
RDAP_BODY="$TMP_DIR/rdap.body"

API_URL="${OPT_API_BASE}/api/tools/v1/residential"
if [ -n "$OPT_IP" ]; then
  API_URL="${API_URL}?ip=${OPT_IP}"
fi

API_CODE="$(curl -sS -D "$API_HDR" -o "$API_BODY" -w "%{http_code}" --max-time "$OPT_TIMEOUT_SEC" -H "Accept: application/json" -A "$UA" "$API_URL" 2>/dev/null || printf "000")"
API_RETRY_AFTER="$(extract_retry_after_header "$API_HDR")"

TARGET_IP="$OPT_IP"
if [ -z "$TARGET_IP" ] && [ "$API_CODE" = "200" ] && [ -s "$API_BODY" ]; then
  if command -v node >/dev/null 2>&1; then
    TARGET_IP="$(node -e "try{const d=JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'));if(d&&d.ip)process.stdout.write(String(d.ip));}catch{}" "$API_BODY")"
  else
    TARGET_IP="$(sed -n 's/.*"ip"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$API_BODY" | head -n 1)"
  fi
fi

RDAP_REGISTRY=""
RDAP_CODE="000"
RDAP_EFFECTIVE_URL=""
RDAP_RETRY_AFTER=""

if [ -n "$TARGET_IP" ] && ! is_private_or_reserved_ip "$TARGET_IP"; then
  if RESOLVED="$(resolve_rdap_url_shell "$TARGET_IP")"; then
    RDAP_REGISTRY="${RESOLVED%%|*}"
    RDAP_URL="${RESOLVED#*|}"
    if [ -n "${IPQC_RDAP_BASE_OVERRIDE:-}" ]; then
      RDAP_URL="${IPQC_RDAP_BASE_OVERRIDE%/}/ip/${TARGET_IP}"
    fi
    RDAP_TIMEOUT="$OPT_TIMEOUT_SEC"
    if [ "$RDAP_TIMEOUT" -gt 4 ]; then
      RDAP_TIMEOUT=4
    fi
    RDAP_META="$(curl -sS -L --max-redirs 3 -D "$RDAP_HDR" -o "$RDAP_BODY" -w "%{http_code}|%{url_effective}" --max-time "$RDAP_TIMEOUT" -H "Accept: application/rdap+json, application/json" -A "$UA" "$RDAP_URL" 2>/dev/null || printf "000|%s" "$RDAP_URL")"
    RDAP_CODE="${RDAP_META%%|*}"
    RDAP_EFFECTIVE_URL="${RDAP_META#*|}"
    RDAP_RETRY_AFTER="$(extract_retry_after_header "$RDAP_HDR")"
  fi
fi

RAW_REPORT_URL="https://ipqc.cc/?ref=ipqc-toolkit&agent=${AGENT}"
if [ -n "$TARGET_IP" ]; then
  RAW_REPORT_URL="https://ipqc.cc/?ip=${TARGET_IP}&ref=ipqc-toolkit&agent=${AGENT}"
fi
DISPLAY_REPORT_URL="$RAW_REPORT_URL"

if command -v node >/dev/null 2>&1; then
  OUT_FILE="$TMP_DIR/out.txt"
  REPORT_URL_FILE="$TMP_DIR/report_url.txt"
  MASK_URL_FILE="$TMP_DIR/mask_url.txt"

  TOOLKIT_ROOT="$TOOLKIT_ROOT" \
  OPT_IP="$TARGET_IP" \
  OPT_JSON="$OPT_JSON" \
  OPT_MASK="$OPT_MASK" \
  OPT_AGENT="$AGENT" \
  API_CODE="$API_CODE" \
  API_RETRY_AFTER="$API_RETRY_AFTER" \
  API_BODY="$API_BODY" \
  RDAP_REGISTRY="$RDAP_REGISTRY" \
  RDAP_CODE="$RDAP_CODE" \
  RDAP_EFFECTIVE_URL="$RDAP_EFFECTIVE_URL" \
  RDAP_RETRY_AFTER="$RDAP_RETRY_AFTER" \
  RDAP_BODY="$RDAP_BODY" \
  OUT_FILE="$OUT_FILE" \
  REPORT_URL_FILE="$REPORT_URL_FILE" \
  MASK_URL_FILE="$MASK_URL_FILE" \
  node --input-type=module <<'NODE_EOF'
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.env.TOOLKIT_ROOT;
const rulesMod = await import(pathToFileURL(path.join(root, 'lib', 'residential-rules.mjs')).href);
const bundleMod = await import(pathToFileURL(path.join(root, 'lib', 'rules-bundle.mjs')).href);
const rdapMod = await import(pathToFileURL(path.join(root, 'lib', 'rdap-local.mjs')).href);
const maskMod = await import(pathToFileURL(path.join(root, 'lib', 'mask-serialize.mjs')).href);
const resScriptMod = await import(pathToFileURL(path.join(root, 'scripts', 'residential.mjs')).href);

const mask = process.env.OPT_MASK === '1';
const asJson = process.env.OPT_JSON === '1';
const agent = process.env.OPT_AGENT || 'unknown';
const apiCode = Number(process.env.API_CODE || '0');
const apiRetry = rdapMod.parseRetryAfterSeconds(process.env.API_RETRY_AFTER || '');

let apiData = null;
if (apiCode >= 200 && apiCode < 300 && fs.existsSync(process.env.API_BODY)) {
  try {
    apiData = JSON.parse(fs.readFileSync(process.env.API_BODY, 'utf8'));
  } catch {
    apiData = null;
  }
}

const targetIp = (apiData && apiData.ip) || process.env.OPT_IP || null;
const officialRegistryUrls =
  (apiData && apiData.officialRegistryUrls) || bundleMod.buildAllOfficialRegistryUrls(targetIp);

let rawReportUrl = apiData && apiData.reportUrl;
if (!rawReportUrl) {
  const u = new URL('https://ipqc.cc/');
  if (targetIp) u.searchParams.set('ip', targetIp);
  u.searchParams.set('ref', 'ipqc-toolkit');
  u.searchParams.set('agent', agent);
  rawReportUrl = u.toString();
}

let gate1;
let gate4;
if (apiData) {
  gate1 = apiData.gates?.networkAttribution
    ? { ...rulesMod.evaluateGate1NetworkAttribution(apiData), ...apiData.gates.networkAttribution }
    : rulesMod.evaluateGate1NetworkAttribution(apiData);
  gate4 = apiData.gates?.reverseDns
    ? { ...rulesMod.evaluateGate4ReverseDns(apiData), ...apiData.gates.reverseDns }
    : rulesMod.evaluateGate4ReverseDns(apiData);
} else {
  const rateLimited = apiCode === 429;
  const reasonCode = rateLimited ? 'api_rate_limited' : 'api_unavailable';
  const errText = rateLimited
    ? `ipqc.cc 工具接口触发限流（HTTP 429，Retry-After: ${apiRetry || 60}s）`
    : `ipqc.cc 工具接口暂不可用（HTTP ${apiCode}）`;
  const ev = [errText, ...(targetIp ? [] : rulesMod.fallbackRegistryLinksList(null, officialRegistryUrls))];
  gate1 = rulesMod.makeDegradedGate('network_attribution', 1, reasonCode, errText, ev, [reasonCode]);
  gate4 = rulesMod.makeDegradedGate('reverse_dns', 4, reasonCode, errText, [errText], [reasonCode]);
}

let gate2;
let gate3;
let showFallback = !apiData;
const isPriv = Boolean(apiData?.isPrivate) || (targetIp ? bundleMod.isPrivateOrReservedIp(targetIp) : false);

if (isPriv) {
  gate2 = rulesMod.makeDegradedGate('prefix_attribution', 2, 'private_or_reserved_ip', '内网或 RFC 保留地址不发起注册局 RDAP 查询', ['RFC 保留/内网地址段'], ['private_or_reserved']);
  gate3 = rulesMod.makeDegradedGate('registry_content', 3, 'private_or_reserved_ip', '内网或 RFC 保留地址无公网注册局登记内容', ['RFC 保留/内网地址段'], ['private_or_reserved']);
} else if (targetIp) {
  const rdapCode = Number(process.env.RDAP_CODE || '0');
  const effUrl = process.env.RDAP_EFFECTIVE_URL || '';
  let regId = process.env.RDAP_REGISTRY || 'unknown';
  if (effUrl.includes('rdap.registro.br')) regId = 'registro_br';
  let regResult;
  if (rdapCode >= 200 && rdapCode < 300 && fs.existsSync(process.env.RDAP_BODY)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(process.env.RDAP_BODY, 'utf8'));
      regResult = rdapMod.sanitizeRdapPayload(parsed, regId, targetIp);
    } catch {
      showFallback = true;
      regResult = {
        registry: regId,
        status: 'unavailable',
        officialUrl: bundleMod.buildOfficialRegistryUrl(regId, targetIp),
        reason: '注册局 RDAP JSON 解析失败',
      };
    }
  } else {
    showFallback = true;
    const rRetry = rdapMod.parseRetryAfterSeconds(process.env.RDAP_RETRY_AFTER || '');
    regResult = {
      registry: regId || 'unknown',
      status: regId ? 'unavailable' : 'unsupported',
      rateLimited: rdapCode === 429,
      retryAfterSeconds: rdapCode === 429 ? (rRetry || 60) : undefined,
      officialUrl: bundleMod.buildOfficialRegistryUrl(regId || 'unknown', targetIp),
      reason:
        rdapCode === 429
          ? `注册局返回 HTTP 429 限流（Retry-After: ${rRetry || 60}s）`
          : `注册局 RDAP 暂不可用（HTTP ${rdapCode}）`,
    };
  }
  gate2 = rulesMod.evaluateGate2PrefixAttribution({ asn: apiData?.asn || null, registry: regResult });
  gate3 = rulesMod.evaluateGate3RegistryContent({ registry: regResult });
} else {
  const reasonCode = apiCode === 429 ? 'api_rate_limited_no_ip' : 'api_unavailable_no_ip';
  const links = rulesMod.fallbackRegistryLinksList(null, officialRegistryUrls);
  gate2 = rulesMod.makeDegradedGate('prefix_attribution', 2, reasonCode, '未指定 IP 且服务端接口暂不可用', links, [reasonCode]);
  gate3 = rulesMod.makeDegradedGate('registry_content', 3, reasonCode, '未指定 IP 且服务端接口暂不可用', links, [reasonCode]);
}

const evalRes = rulesMod.mergeFourGates({
  networkAttribution: gate1,
  prefixAttribution: gate2,
  registryContent: gate3,
  reverseDns: gate4,
});

const jsonPayload = maskMod.buildResidentialJsonPayload(evalRes, {
  reportUrl: rawReportUrl,
  ruleVersion: rulesMod.RULE_BUNDLE_VERSION,
  disclaimer: apiData?.disclaimer,
  mask,
  knownIp: targetIp,
});

const outputText = asJson
  ? JSON.stringify(jsonPayload, null, 2)
  : resScriptMod.formatResidentialText(jsonPayload, {
      targetIp,
      mask,
      showFallbackUrls: showFallback,
      officialRegistryUrls,
    });

fs.writeFileSync(process.env.OUT_FILE, `${outputText}\n`, 'utf8');
fs.writeFileSync(process.env.REPORT_URL_FILE, rawReportUrl, 'utf8');
fs.writeFileSync(process.env.MASK_URL_FILE, jsonPayload.reportUrl, 'utf8');
NODE_EOF

  cat "$OUT_FILE"
  RAW_REPORT_URL="$(cat "$REPORT_URL_FILE")"
  DISPLAY_REPORT_URL="$(cat "$MASK_URL_FILE")"
else
  # Zero-Node pure POSIX bash fallback
  DISP_IP="${TARGET_IP:-未知}"
  if [ "$OPT_MASK" -eq 1 ] && [ -n "$TARGET_IP" ]; then
    DISP_IP="$(mask_ip_shell "$TARGET_IP")"
    DISPLAY_REPORT_URL="https://ipqc.cc/?ip=${DISP_IP}&ref=ipqc-toolkit&agent=${AGENT}"
  fi
  if [ "$OPT_JSON" -eq 1 ]; then
    cat <<EOF
{
  "verdict": "无法确认",
  "gates": {
    "networkAttribution": { "status": "unknown", "reasonCode": "curl_fallback_no_node", "tags": [], "evidence": ["API HTTP ${API_CODE}"] },
    "prefixAttribution": { "status": "unknown", "reasonCode": "curl_fallback_no_node", "tags": [], "evidence": ["RDAP HTTP ${RDAP_CODE}"] },
    "registryContent": { "status": "unknown", "reasonCode": "curl_fallback_no_node", "tags": [], "evidence": ["RDAP HTTP ${RDAP_CODE}"] },
    "reverseDns": { "status": "unknown", "reasonCode": "curl_fallback_no_node", "tags": [], "evidence": ["API HTTP ${API_CODE}"] }
  },
  "reportUrl": "${DISPLAY_REPORT_URL}",
  "ruleVersion": "2026.12.10-v1",
  "disclaimer": "仅反映网络层与公开登记信号，不构成服务可用性或合规承诺"
}
EOF
  else
    printf "[IPQC 真住宅判定] 目标 IP：%s\n" "$DISP_IP"
    printf "结论：无法确认（无 Node 运行时，仅执行 curl 基础状态探测：API HTTP %s / RDAP HTTP %s）\n" "$API_CODE" "$RDAP_CODE"
    printf "数据来自 ipqc.cc · 完整报告：%s\n" "$DISPLAY_REPORT_URL"
  fi
fi

if [ "$OPT_OPEN" -eq 1 ]; then
  open_browser_shell "$RAW_REPORT_URL" "$DISPLAY_REPORT_URL"
fi
