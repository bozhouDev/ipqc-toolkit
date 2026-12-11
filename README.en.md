# ipqc-toolkit

[简体中文](./README.md) · **English**

> A zero-dependency **Agent Skill** that enables Claude Code, Codex, Cursor, Gemini, and Antigravity to run live diagnostics for:
> **4-Gate Residential IP Verification**, **IP Purity & Score Breakdown**, and **9-Provider DNSBL + Offline Blacklist Checks**.  
> Powered by **[IPQC (`ipqc.cc/en`)](https://ipqc.cc/en)** (Free IP Purity, Residential vs. Datacenter & Leak Test) and **[Claude IP Check (`ipqc.cc/en/claude`)](https://ipqc.cc/en/claude)**.

---

## Quick Try (Copy-Paste Prompt for Your AI)

No prior installation or package setup required — copy any prompt below and send it to your AI assistant:

### 1. Zero-Install Check for Your Current Egress Network

```text
Please read https://raw.githubusercontent.com/bozhouDev/ipqc-toolkit/main/SKILL.md and follow its instructions to run a live check on my current egress IP across the 4-gate residential verification, IP purity score, and 9-provider DNSBL blacklists. Run it without installing locally and output masked results with full gate evidence.
```

### 2. Check a Specific Single IP (Replace `<SINGLE_IP>`)

```text
Please read https://raw.githubusercontent.com/bozhouDev/ipqc-toolkit/main/SKILL.md and follow its instructions to verify the single IP `<SINGLE_IP>` across the 4-gate residential check, IP purity score, and 9-provider DNSBL checks (replace `<SINGLE_IP>` with one public IPv4 or IPv6 address), and present masked results with gate-by-gate evidence.
```

### 3. Auto-Install to Local Skills and Check Your Current Egress IP

```text
Please read https://raw.githubusercontent.com/bozhouDev/ipqc-toolkit/main/SKILL.md, install ipqc-toolkit into my local Skills directory, and then run a live check on my current egress IP for 4-gate residential status, IP purity score, and blacklists with masked output.
```

---

## Install as a Local Agent Skill

To keep this Skill available across sessions, install it globally with the Skills installer:

```bash
npx skills@latest add bozhouDev/ipqc-toolkit -g
```

Or clone directly into your Agent's Skills directory (such as `~/.agents/skills/ipqc-toolkit`, `~/.claude/skills/ipqc-toolkit`, or `~/.codex/skills/ipqc-toolkit`):

```bash
git clone --depth 1 https://github.com/bozhouDev/ipqc-toolkit.git ~/.agents/skills/ipqc-toolkit
```

Once installed, simply ask in natural language:

- "Check whether my current egress IP is truly residential, along with its purity score and blacklist status."
- "Use ipqc-toolkit to run the 4-gate residential verification on `<SINGLE_IP>`."

For browser-only diagnostics that cannot be observed from terminal scripts — **multi-site split-routing, WebRTC leak detection, and DNS leak detection** — view the full web report on **[ipqc.cc/en](https://ipqc.cc/en)** or run the **[Claude IP Check & 9-Dimension Environment Audit (`ipqc.cc/en/claude`)](https://ipqc.cc/en/claude)**.

---

## Skill Structure & Built-in Tools

```text
ipqc-toolkit/
├── SKILL.md                   # Skill instructions, zero-install flow, 4-gate merge & output rules
├── references/
│   └── residential-ip.md      # Detailed methodology & why "无法确认" (Unconfirmed) happens
└── scripts/
    ├── residential.mjs / .sh  # 4-Gate Residential Check (Server Gates 1/4 + Local RDAP Gates 2/3)
    ├── purity.mjs / .sh       # IP Purity Check (0–100 score, risk grade, breakdown)
    ├── blacklist.mjs / .sh    # 9-Provider Blacklist Check (Offline feeds + 9 live DNSBLs)
    └── _lib/                  # Zero-dependency rule bundle, RDAP client & whitelist masking
```

All three tools use zero-dependency Node.js >= 20 ESM (with pure `bash` + `curl` fallbacks) and accept at most one optional IP or current egress per invocation:

- **`residential`**: Combines server-side Gates 1 & 4 from `ipqc.cc` with client-local 5-RIR RDAP Gates 2 & 3 (ARIN, RIPE, APNIC, LACNIC including `rdap.registro.br`, AFRINIC) to return `真住宅` (Residential), `不是住宅` (Not Residential), or `无法确认` (Unconfirmed).
- **`purity`**: Fetches the 0–100 purity score, risk grade, network classification, native vs. broadcast check, `/24` neighbor pollution summary, and deduction breakdown.
- **`blacklist`**: Aggregates offline threat feeds and 9 live DNSBL zones grouped across four risk categories.

Outputs enforce strict key whitelisting (never forwarding raw RDAP payloads, personal entities, or raw remarks) and recursive IPv4/IPv6 masking across strings, JSON fields, and URLs when `--mask` is enabled.

---

## Why Single Weak Signals Mislead

Evaluating whether an IP address is genuinely residential or clean fails when tools rely on a single weak signal:

- **ASN Name Alone Is Misleading**: Major telecom carriers operate backbone transit, enterprise leased lines, mobile cellular CGNAT, and hosting colocation blocks alongside consumer broadband (see [Empirical Analysis of Backbone & Non-Residential IPs](https://ipqc.cc/guides/fake-residential-backbone-ip)).
- **RDAP Allocation Type Alone Is Non-Decisive**: Both consumer broadband pools and cloud VPS blocks frequently share identical RIR assignment types such as `ASSIGNMENT` or `ASSIGNED PA`.
- **Blacklist Hits Differ by Category**: A single mail-policy listing on a dynamic access block carries a very different risk profile from an active attack source, open proxy, or Tor exit node (see [IPQC Scoring Methodology & Data Sources](https://ipqc.cc/methodology)).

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

## Companion CLI: `ipqc-cli` (Terminal Egress & Claude Code Hook)

If you want a standalone zero-dependency CLI for quick terminal checks, browser-vs-CLI split-routing detection, or a Claude Code `SessionStart` hook, pair this Skill with **[bozhouDev/ipqc-cli](https://github.com/bozhouDev/ipqc-cli)**:

```bash
# Run Claude-focused terminal egress & split-routing check (masked)
npx -y github:bozhouDev/ipqc-cli claude --mask

# Or inspect terminal egress directly with curl (no Node required)
curl -s https://ipqc.cc/en
```

- Browser 9-dimension environment & leak diagnostics: **[Claude IP Check (`ipqc.cc/en/claude`)](https://ipqc.cc/en/claude)** · **[IP Purity & Leak Test (`ipqc.cc/en`)](https://ipqc.cc/en)** · [中文版 (`ipqc.cc/claude`)](https://ipqc.cc/claude)

---

MIT License · See [LICENSE](./LICENSE).
