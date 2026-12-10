# ipqc-toolkit

[简体中文](./README.md) · **English**

> A zero-dependency **Agent Skill & CLI toolkit** for three essential network diagnostics:  
> **4-Gate Residential IP Verification**, **IP Purity & Score Breakdown**, and **9-Provider DNSBL + Offline Blacklist Checks**.  
> Powered by **[IPQC (ipqc.cc)](https://ipqc.cc/)**.

---

## A Practical Field Guide to IP Purity & Residential IP Verification

Evaluating whether an IP address is genuinely residential or clean fails when tools rely on a single weak signal:

- **ASN Name Alone Is Misleading**: Major telecom carriers operate backbone transit, enterprise leased lines, mobile cellular CGNAT, and hosting colocation blocks alongside consumer broadband (see [Empirical Analysis of Backbone & Non-Residential IPs](https://ipqc.cc/guides/fake-residential-backbone-ip)).
- **RDAP Allocation Type Alone Is Non-Decisive**: Both consumer broadband pools and cloud VPS blocks frequently share identical RIR assignment types such as `ASSIGNMENT` or `ASSIGNED PA`.
- **Blacklist Hits Differ by Category**: A single mail-policy listing on a dynamic access block carries a very different risk profile from an active attack source, open proxy, or Tor exit node (see [IPQC Scoring Methodology & Data Sources](https://ipqc.cc/methodology)).

`ipqc-toolkit` packages this evidence-first pipeline into a portable Agent Skill and standalone scripts:

1. **Three Honest Verdicts**: Returns `真住宅` (Residential), `不是住宅` (Not Residential), or `无法确认` (Unconfirmed) — never forcing a guess when evidence is missing.
2. **Client-Local 5-RIR RDAP Queries**: Resolves IANA CC0 RDAP Bootstrap directly from the user's machine across ARIN, RIPE, APNIC, LACNIC (including `rdap.registro.br` HTTP 307 redirects), and AFRINIC, strictly respecting `HTTP 429 Retry-After` and keeping raw contacts, personal entities, and raw remarks out of outputs.
3. **Strict Whitelist `--mask --json`**: Builds JSON outputs from explicit allowed keys only (never raw-serializing RDAP or API payloads), and with `--mask` recursively redacts every IPv4/IPv6 literal across all strings and URLs (including `?ip=` query parameters).
4. **Zero Dependencies**: Pure Node.js >= 20 ESM with zero npm packages, paired with portable `bash` + `curl` scripts.

---

## Included Tools

| Tool | Node Script | Bash `curl` Script | Purpose |
| --- | --- | --- | --- |
| `residential` | `scripts/residential.mjs` | `scripts/residential.sh` | **4-Gate Residential Check**: Server Gates 1 & 4 + client-local RDAP Gates 2 & 3 |
| `purity` | `scripts/purity.mjs` | `scripts/purity.sh` | **IP Purity Check**: 0–100 purity score, risk grade, network type, native check, and breakdown |
| `blacklist` | `scripts/blacklist.mjs` | `scripts/blacklist.sh` | **9-Provider Blacklist Check**: Offline threat feeds + 9 live DNSBLs grouped by category |

---

## The 4-Gate Residential Verification Model

| Gate | What It Checks | Source | `fail` (Strong Counter-Evidence) | `pass` (Strong Evidence) | `unknown` (Honest Gap) |
| --- | --- | --- | --- | --- | --- |
| Gate 1: Network Attribution | ASN classification & egress flags | `ipqc.cc` | Datacenter, cloud, CDN, backbone transit, business, education, government, mobile cellular (mobile is not residential), Tor/VPN/proxy/relay | Verified residential or ISP access candidate | Insufficient ASN/type data |
| Gate 2: Prefix Attribution | Direct registrant organization | Local 5-RIR RDAP | Matches curated cloud/hosting organization list | Matches ASN org via curated ISP alias table (without `rwhois` hint) | Unlisted mismatch, IP leasing, missing `kind=org` registrant, `rwhois` hint, or unavailable |
| Gate 3: Registry Content | Netname & remarks word boundaries | Local 5-RIR RDAP | Word-boundary hosting/anonymizer keyword hit | Broadband access keyword hit with no hosting or `STATIC` keyword | Contains `STATIC` (fixed-IP broadband) or no keyword hits |
| Gate 4: Reverse DNS | PTR & forward confirmation | `ipqc.cc` | FCrDNS verified + curated hosting PTR suffix | FCrDNS verified + curated ISP residential PTR ownership | No PTR (`NXDOMAIN`), unconfirmed FCrDNS, isolated `static/host/biz`, or neighbor-only |

Merge order: **Any `fail` → `不是住宅`; all 4 `pass` → `真住宅`; otherwise → `无法确认`**.  
For detailed RIR-specific caveats (such as RIPE `kind=individual` maintainers, APNIC missing registrants, and LACNIC `90KB+` blocks), see [`references/residential-ip.md`](./references/residential-ip.md) and [ipqc.cc/methodology](https://ipqc.cc/methodology).

---

## 9 Live DNSBLs Across 4 Categories

`blacklist` combines offline threat feeds (IPsum, Bitwire, Spamhaus DROP / ASN-DROP, Tor Exit, BotProxy) with 9 live DNSBL zones grouped into:

- **`mail_policy`**: SpamCop, Barracuda, UCEPROTECT L1, S5H, 0spam, JustSpam
- **`attack`**: Blocklist.de, DroneBL (attack/botnet/compromised gateway return codes)
- **`proxy_abuse`**: DroneBL (open SOCKS/HTTP proxy, proxy chain, open resolver, abusive VPN return codes)
- **`tor_exit`**: dan.me.uk Tor Exit (deduplicated with offline Tor exit feed)

---

## Quick Start

Requires Node.js >= 20 (or `bash` + `curl`). Queries a single optional IP or current terminal egress only — multi-IP, CIDR, and file batch inputs are rejected.

```bash
git clone https://github.com/bozhouDev/ipqc-toolkit.git
cd ipqc-toolkit

# 1. 4-gate residential check on current egress (masked)
node scripts/residential.mjs --mask

# 2. Check a specific single IP with strict whitelisted masked JSON
node scripts/residential.mjs 198.51.100.42 --mask --json

# 3. IP purity score & deduction breakdown
node scripts/purity.mjs --mask

# 4. 9-provider DNSBL & offline blacklist status
node scripts/blacklist.mjs 198.51.100.42 --mask

# 5. Pure bash + curl fallback
bash scripts/residential.sh --mask
```

### CLI Options

| Option | Description |
| --- | --- |
| `[ip]` | Optional single IPv4 or IPv6 address (defaults to caller egress) |
| `--json` | Emit strict whitelisted JSON output |
| `--mask` | Recursively redact all IPv4/IPv6 literals across strings and URLs (including `?ip=`) |
| `--open` | Open the full report in the default browser (`open` / `xdg-open` / `cmd /c start ""`; prints URL on failure) |
| `--api-base <url>` | Override API base URL (also reads `IPQC_API_BASE`) |

---

## Using as an Agent Skill

Install or link this repository directory into your Agent Skill path (Claude Code, Codex, Cursor, Gemini CLI, etc.). The toolkit automatically detects the calling agent from environment variables and attaches a standard `User-Agent`:

- `SKILL.md`: Tool catalog, invocation commands, 4-gate interpretation, single-line attribution, and on-demand soft browser prompt rules.
- `references/residential-ip.md`: Methodology reference explaining data sources and why `无法确认` occurs frequently on real lines.

Browser-only diagnostics — **multi-site split-routing, WebRTC leak detection, and DNS leak detection** — are available on [ipqc.cc](https://ipqc.cc/).

---

## Testing & Rule Sync Verification

```bash
# Run native node:test suite
npm test

# Verify rule bundle parity against sibling ../ipqc repository
node scripts/sync-from-ipqc.mjs --check
```

### Suggested GitHub Repository Topics

`ip` · `residential-ip` · `proxy-check` · `dnsbl` · `rdap` · `agent-skill` · `ip-purity` · `ipqc`

MIT License · See [LICENSE](./LICENSE).
