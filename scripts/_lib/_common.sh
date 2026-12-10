#!/usr/bin/env bash
# Shared POSIX/bash helpers for ipqc-toolkit curl scripts.

TOOLKIT_VERSION="0.1.0"

detect_agent() {
  if [ "${CLAUDECODE:-}" = "1" ] || [ "${CLAUDECODE:-}" = "true" ]; then
    printf "claude-code"
    return
  fi
  if env | grep -qE '^CODEX_[A-Za-z0-9_]*=.+'; then
    printf "codex"
    return
  fi
  if [ -n "${CURSOR_TRACE_ID:-}" ]; then
    printf "cursor"
    return
  fi
  case "${GEMINI_CLI:-}" in
    ""|"0"|"false"|"FALSE"|"no"|"NO") ;;
    *)
      printf "gemini-cli"
      return
      ;;
  esac
  if env | grep -qE '^(ANTIGRAVITY|ORCA)_[A-Za-z0-9_]*=.+'; then
    printf "antigravity"
    return
  fi
  printf "unknown"
}

is_valid_ipv4() {
  local ip="$1"
  case "$ip" in
    *[!0-9.]*) return 1 ;;
  esac
  local IFS='.'
  set -- $ip
  [ "$#" -eq 4 ] || return 1
  local oct
  for oct in "$@"; do
    [ -n "$oct" ] || return 1
    case "$oct" in
      0) ;;
      0*) return 1 ;;
    esac
    [ "$oct" -ge 0 ] 2>/dev/null && [ "$oct" -le 255 ] 2>/dev/null || return 1
  done
  return 0
}

is_valid_ipv6() {
  local ip="$1"
  case "$ip" in
    *:*) ;;
    *) return 1 ;;
  esac
  local bare="${ip%%\%*}"
  local len=${#bare}
  [ "$len" -ge 2 ] && [ "$len" -le 45 ] || return 1
  case "$bare" in
    *[!0-9a-fA-F:.]*) return 1 ;;
  esac
  # Reject multiple :: occurrences
  local stripped="${bare#*::}"
  if [ "$stripped" != "$bare" ]; then
    case "$stripped" in
      *::*) return 1 ;;
    esac
  fi
  return 0
}

is_valid_ip() {
  is_valid_ipv4 "$1" || is_valid_ipv6 "$1"
}

is_private_or_reserved_ip() {
  local ip="$1"
  if is_valid_ipv4 "$ip"; then
    local IFS='.'
    set -- $ip
    local a="$1" b="$2" c="$3"
    [ "$a" -eq 0 ] && return 0
    [ "$a" -eq 10 ] && return 0
    [ "$a" -eq 100 ] && [ "$b" -ge 64 ] && [ "$b" -le 127 ] && return 0
    [ "$a" -eq 127 ] && return 0
    [ "$a" -eq 169 ] && [ "$b" -eq 254 ] && return 0
    [ "$a" -eq 172 ] && [ "$b" -ge 16 ] && [ "$b" -le 31 ] && return 0
    [ "$a" -eq 192 ] && [ "$b" -eq 0 ] && { [ "$c" -eq 0 ] || [ "$c" -eq 2 ]; } && return 0
    [ "$a" -eq 192 ] && [ "$b" -eq 88 ] && [ "$c" -eq 99 ] && return 0
    [ "$a" -eq 192 ] && [ "$b" -eq 168 ] && return 0
    [ "$a" -eq 198 ] && { [ "$b" -eq 18 ] || [ "$b" -eq 19 ]; } && return 0
    [ "$a" -eq 198 ] && [ "$b" -eq 51 ] && [ "$c" -eq 100 ] && return 0
    [ "$a" -eq 203 ] && [ "$b" -eq 0 ] && [ "$c" -eq 113 ] && return 0
    [ "$a" -ge 224 ] && return 0
    return 1
  fi
  local lower
  lower="$(printf "%s" "$ip" | tr '[:upper:]' '[:lower:]')"
  case "$lower" in
    ::|::1|fc*|fd*|fe80*|feb*|fec*|fed*|fee*|fef*|ff*|2001:db8:*|2001:0db8:*)
      return 0
      ;;
  esac
  return 1
}

mask_ip_shell() {
  local ip="$1"
  if is_valid_ipv4 "$ip"; then
    local IFS='.'
    set -- $ip
    printf "%s.%s.x.x" "$1" "$2"
    return
  fi
  if is_valid_ipv6 "$ip"; then
    case "$ip" in
      ::*) printf "::xxxx" ;;
      *)
        local g1 g2
        g1="$(printf "%s" "$ip" | cut -d: -f1)"
        g2="$(printf "%s" "$ip" | cut -d: -f2)"
        printf "%s:%s::xxxx" "${g1:-0}" "${g2:-0}"
        ;;
    esac
    return
  fi
  printf "%s" "$ip"
}

resolve_rdap_url_shell() {
  local ip="$1"
  if is_private_or_reserved_ip "$ip"; then
    return 1
  fi
  if is_valid_ipv4 "$ip"; then
    local a="${ip%%.*}"
    local reg=""
    case "$a" in
      1|14|27|36|39|42|43|49|58|59|60|61|101|103|106|110|111|112|113|114|115|116|117|118|119|120|121|122|123|124|125|126|133|150|153|163|171|175|180|182|183|202|203|210|211|218|219|220|221|222|223)
        reg="apnic"
        ;;
      2|5|25|31|37|46|51|53|57|62|77|78|79|80|81|82|83|84|85|86|87|88|89|90|91|92|93|94|95|109|141|145|151|176|178|185|188|193|194|195|212|213|217)
        reg="ripe"
        ;;
      41|102|105|154|196|197)
        reg="afrinic"
        ;;
      177|179|181|186|187|189|190|191|200|201)
        reg="lacnic"
        ;;
      3|4|6|7|8|9|11|12|13|15|16|17|18|19|20|21|22|23|24|26|28|29|30|32|33|34|35|38|40|44|45|47|48|50|52|54|55|56|63|64|65|66|67|68|69|70|71|72|73|74|75|76|96|97|98|99|100|104|107|108|128|129|130|131|132|134|135|136|137|138|139|140|142|143|144|146|147|148|149|152|155|156|157|158|159|160|161|162|164|165|166|167|168|169|170|172|173|174|184|192|198|199|204|205|206|207|208|209|214|215|216)
        reg="arin"
        ;;
      *)
        return 1
        ;;
    esac
    case "$reg" in
      arin) printf "arin|https://rdap.arin.net/registry/ip/%s" "$ip" ;;
      ripe) printf "ripe|https://rdap.db.ripe.net/ip/%s" "$ip" ;;
      apnic) printf "apnic|https://rdap.apnic.net/ip/%s" "$ip" ;;
      lacnic) printf "lacnic|https://rdap.lacnic.net/rdap/ip/%s" "$ip" ;;
      afrinic) printf "afrinic|https://rdap.afrinic.net/rdap/ip/%s" "$ip" ;;
    esac
    return 0
  fi

  local lower
  lower="$(printf "%s" "$ip" | tr '[:upper:]' '[:lower:]')"
  local reg=""
  case "$lower" in
    2001:12*|2001:13*|280*) reg="lacnic" ;;
    2001:42*|2001:43*|2c*) reg="afrinic" ;;
    2001:2*|2001:3*|2001:44*|2001:45*|2001:c*|2001:d*|2001:e*|2001:f*|2001:8*|2001:9*|2001:a*|2001:b*|24*)
      reg="apnic"
      ;;
    2001:40*|2001:41*|2001:46*|2001:47*|2001:4a*|2001:4b*|2001:4c*|2001:4d*|2001:6*|2001:7*|2001:14*|2001:15*|2001:16*|2001:17*|2001:1a*|2001:1b*|2001:1c*|2001:1d*|2001:1e*|2001:1f*|2001:5*|2003:*|2a*)
      reg="ripe"
      ;;
    2001:4*|2001:5*|2001:18*|2001:19*|2001:48*|2001:49*|26*)
      reg="arin"
      ;;
    *)
      return 1
      ;;
  esac
  case "$reg" in
    arin) printf "arin|https://rdap.arin.net/registry/ip/%s" "$ip" ;;
    ripe) printf "ripe|https://rdap.db.ripe.net/ip/%s" "$ip" ;;
    apnic) printf "apnic|https://rdap.apnic.net/ip/%s" "$ip" ;;
    lacnic) printf "lacnic|https://rdap.lacnic.net/rdap/ip/%s" "$ip" ;;
    afrinic) printf "afrinic|https://rdap.afrinic.net/rdap/ip/%s" "$ip" ;;
  esac
  return 0
}

OPT_IP=""
OPT_JSON=0
OPT_MASK=0
OPT_OPEN=0
OPT_HELP=0
OPT_VERSION=0
OPT_API_BASE="${IPQC_API_BASE:-https://ipqc.cc}"
OPT_TIMEOUT_SEC="8"

parse_common_args() {
  local pos_count=0
  while [ "$#" -gt 0 ]; do
    case "$1" in
      -h|--help)
        OPT_HELP=1
        shift
        ;;
      -v|--version)
        OPT_VERSION=1
        shift
        ;;
      --json)
        OPT_JSON=1
        shift
        ;;
      --mask)
        OPT_MASK=1
        shift
        ;;
      --open)
        OPT_OPEN=1
        shift
        ;;
      --api-base)
        [ "$#" -ge 2 ] || { printf "Error: Missing value for --api-base\n" >&2; return 1; }
        OPT_API_BASE="${2%/}"
        shift 2
        ;;
      --api-base=*)
        OPT_API_BASE="${1#*=}"
        OPT_API_BASE="${OPT_API_BASE%/}"
        shift
        ;;
      --timeout)
        [ "$#" -ge 2 ] || { printf "Error: Missing value for --timeout\n" >&2; return 1; }
        local ms="$2"
        OPT_TIMEOUT_SEC=$(( (ms + 999) / 1000 ))
        [ "$OPT_TIMEOUT_SEC" -ge 1 ] || OPT_TIMEOUT_SEC=1
        shift 2
        ;;
      --timeout=*)
        local ms="${1#*=}"
        OPT_TIMEOUT_SEC=$(( (ms + 999) / 1000 ))
        [ "$OPT_TIMEOUT_SEC" -ge 1 ] || OPT_TIMEOUT_SEC=1
        shift
        ;;
      -f|--file|--file=*|--input|--input=*|--batch|--batch=*|--list|--list=*|--ips|--ips=*|--stdin|-)
        printf "Error: 不支持批量或文件参数 (%s)：每次仅允许查询单个可选 IP\n" "$1" >&2
        return 1
        ;;
      -*)
        printf "Error: 未知参数: %s\n" "$1" >&2
        return 1
        ;;
      *)
        pos_count=$((pos_count + 1))
        if [ "$pos_count" -gt 1 ]; then
          printf "Error: 不支持多 IP 批量查询：每次仅允许查询单个可选 IP\n" >&2
          return 1
        fi
        case "$1" in
          @*|*,*|*\;*|*/*|*[[:space:]]*)
            printf "Error: 不支持批量列表、CIDR 或文件输入 (%s)：每次仅允许传入单个 IPv4 或 IPv6 地址\n" "$1" >&2
            return 1
            ;;
        esac
        if ! is_valid_ip "$1"; then
          printf "Error: 无效的 IP 地址或不受支持的参数 (%s)\n" "$1" >&2
          return 1
        fi
        OPT_IP="$1"
        shift
        ;;
    esac
  done
  return 0
}

extract_retry_after_header() {
  local hdr_file="$1"
  [ -f "$hdr_file" ] || return 0
  awk 'BEGIN{IGNORECASE=1} /^retry-after:/ { sub(/^[^:]+:[[:space:]]*/, ""); gsub(/\r/, ""); val=$0 } END { if (val != "") print val }' "$hdr_file"
}

open_browser_shell() {
  local raw_url="$1"
  local display_url="$2"
  case "$(uname -s 2>/dev/null || printf unknown)" in
    Darwin)
      open "$raw_url" >/dev/null 2>&1 && return 0
      ;;
    Linux)
      xdg-open "$raw_url" >/dev/null 2>&1 && return 0
      ;;
    MINGW*|MSYS*|CYGWIN*)
      cmd.exe /c start "" "$raw_url" >/dev/null 2>&1 && return 0
      ;;
  esac
  printf "无法自动打开浏览器，请手动访问：%s\n" "$display_url" >&2
  return 0
}
