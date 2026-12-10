#!/usr/bin/env bash
# ipqc-toolkit curl edition: blacklist (九家 DNSBL 与离线黑名单查询)
set -eu

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TOOLKIT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
# shellcheck source=./_common.sh
. "$SCRIPT_DIR/_common.sh"

parse_common_args "$@" || exit 1

if [ "$OPT_HELP" -eq 1 ]; then
  cat <<EOF
ipqc-toolkit blacklist v${TOOLKIT_VERSION} (curl) — 九家 DNSBL 与离线黑名单查询
Usage:
  bash scripts/blacklist.sh [ip] [--json] [--mask] [--open] [--api-base <url>] [--timeout <ms>]
EOF
  exit 0
fi

if [ "$OPT_VERSION" -eq 1 ]; then
  printf "%s\n" "$TOOLKIT_VERSION"
  exit 0
fi

AGENT="$(detect_agent)"
UA="ipqc-toolkit/${TOOLKIT_VERSION} (tool=blacklist; agent=${AGENT})"

TMP_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

API_HDR="$TMP_DIR/api.hdr"
API_BODY="$TMP_DIR/api.body"

API_URL="${OPT_API_BASE}/api/tools/v1/blacklist"
if [ -n "$OPT_IP" ]; then
  API_URL="${API_URL}?ip=${OPT_IP}"
fi

API_CODE="$(curl -sS -D "$API_HDR" -o "$API_BODY" -w "%{http_code}" --max-time "$OPT_TIMEOUT_SEC" -H "Accept: application/json" -A "$UA" "$API_URL" 2>/dev/null || printf "000")"
API_RETRY_AFTER="$(extract_retry_after_header "$API_HDR")"

RAW_REPORT_URL="https://ipqc.cc/?ref=ipqc-toolkit&agent=${AGENT}"
if [ -n "$OPT_IP" ]; then
  RAW_REPORT_URL="https://ipqc.cc/?ip=${OPT_IP}&ref=ipqc-toolkit&agent=${AGENT}"
fi
DISPLAY_REPORT_URL="$RAW_REPORT_URL"

if command -v node >/dev/null 2>&1; then
  OUT_FILE="$TMP_DIR/out.txt"
  REPORT_URL_FILE="$TMP_DIR/report_url.txt"
  MASK_URL_FILE="$TMP_DIR/mask_url.txt"

  TOOLKIT_ROOT="$TOOLKIT_ROOT" \
  OPT_IP="$OPT_IP" \
  OPT_JSON="$OPT_JSON" \
  OPT_MASK="$OPT_MASK" \
  OPT_AGENT="$AGENT" \
  API_CODE="$API_CODE" \
  API_RETRY_AFTER="$API_RETRY_AFTER" \
  API_BODY="$API_BODY" \
  OUT_FILE="$OUT_FILE" \
  REPORT_URL_FILE="$REPORT_URL_FILE" \
  MASK_URL_FILE="$MASK_URL_FILE" \
  node --input-type=module <<'NODE_EOF'
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.env.TOOLKIT_ROOT;
const rdapMod = await import(pathToFileURL(path.join(root, 'lib', 'rdap-local.mjs')).href);
const maskMod = await import(pathToFileURL(path.join(root, 'lib', 'mask-serialize.mjs')).href);
const blScriptMod = await import(pathToFileURL(path.join(root, 'scripts', 'blacklist.mjs')).href);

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
let rawReportUrl = apiData && apiData.reportUrl;
if (!rawReportUrl) {
  const u = new URL('https://ipqc.cc/');
  if (targetIp) u.searchParams.set('ip', targetIp);
  u.searchParams.set('ref', 'ipqc-toolkit');
  u.searchParams.set('agent', agent);
  rawReportUrl = u.toString();
}

const sourceObj = apiData
  ? apiData
  : {
      degraded: true,
      ip: targetIp,
      error:
        apiCode === 429
          ? `ipqc.cc 工具接口触发限流（HTTP 429，Retry-After: ${apiRetry || 60}s）`
          : `ipqc.cc 工具接口暂不可用（HTTP ${apiCode}）`,
      retryAfterSeconds: apiCode === 429 ? (apiRetry || 60) : undefined,
      reportUrl: rawReportUrl,
    };

const jsonPayload = maskMod.buildBlacklistJsonPayload(sourceObj, {
  mask,
  knownIp: targetIp,
});

const outText = asJson
  ? JSON.stringify(jsonPayload, null, 2)
  : blScriptMod.formatBlacklistText(jsonPayload);

fs.writeFileSync(process.env.OUT_FILE, `${outText}\n`, 'utf8');
fs.writeFileSync(process.env.REPORT_URL_FILE, rawReportUrl, 'utf8');
fs.writeFileSync(process.env.MASK_URL_FILE, jsonPayload.reportUrl, 'utf8');
NODE_EOF

  cat "$OUT_FILE"
  RAW_REPORT_URL="$(cat "$REPORT_URL_FILE")"
  DISPLAY_REPORT_URL="$(cat "$MASK_URL_FILE")"
else
  TARGET_IP="${OPT_IP:-}"
  if [ -z "$TARGET_IP" ] && [ -s "$API_BODY" ]; then
    TARGET_IP="$(sed -n 's/.*"ip"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$API_BODY" | head -n 1)"
  fi
  DISP_IP="${TARGET_IP:-未知}"
  if [ "$OPT_MASK" -eq 1 ] && [ -n "$TARGET_IP" ]; then
    DISP_IP="$(mask_ip_shell "$TARGET_IP")"
    DISPLAY_REPORT_URL="https://ipqc.cc/?ip=${DISP_IP}&ref=ipqc-toolkit&agent=${AGENT}"
  elif [ -n "$TARGET_IP" ]; then
    RAW_REPORT_URL="https://ipqc.cc/?ip=${TARGET_IP}&ref=ipqc-toolkit&agent=${AGENT}"
    DISPLAY_REPORT_URL="$RAW_REPORT_URL"
  fi
  HITS="$(sed -n 's/.*"blacklistHitCount"[[:space:]]*:[[:space:]]*\([0-9][0-9]*\).*/\1/p' "$API_BODY" | head -n 1)"
  if [ "$OPT_JSON" -eq 1 ]; then
    printf '{"status":"%s","ip":"%s","blacklistHitCount":%s,"reportUrl":"%s"}\n' \
      "$([ "$API_CODE" = "200" ] && printf "ok" || printf "unavailable")" \
      "$DISP_IP" "${HITS:-0}" "$DISPLAY_REPORT_URL"
  else
    printf "[IPQC 九家黑名单查询] 目标 IP：%s | HTTP %s | 命中计数：%s\n" "$DISP_IP" "$API_CODE" "${HITS:-0}"
    printf "数据来自 ipqc.cc · 完整报告：%s\n" "$DISPLAY_REPORT_URL"
  fi
fi

if [ "$OPT_OPEN" -eq 1 ]; then
  open_browser_shell "$RAW_REPORT_URL" "$DISPLAY_REPORT_URL"
fi
