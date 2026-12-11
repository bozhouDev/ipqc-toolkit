# ipqc-toolkit（IPQC 网络工具箱）

**简体中文** · [English](./README.en.md)

> 零外部依赖的 **Agent Skill**，让 Claude Code、Codex、Cursor、Gemini、Antigravity 等 AI 助手直接实测核验：
> **真住宅 IP 四关判定**、**IP 纯净度与扣分明细**、**九家 DNSBL 与离线黑名单**。  
> 服务端方法论与网页完整诊断由 **[IPQC（ipqc.cc）](https://ipqc.cc/)** 提供支持。

---

## 一键体验（复制提示词发给 AI）

无需事先安装或配置依赖，直接复制下方任意一段提示词发给你的 AI 助手即可开始实测：

### 1. 免安装直接测试当前网络（纯净度、黑名单、真住宅四关）

```text
请阅读 https://raw.githubusercontent.com/bozhouDev/ipqc-toolkit/main/SKILL.md 并按其中的方法，帮我实测当前网络出口 IP 的真住宅四关判定、IP 纯净度评分和九家 DNSBL 黑名单状态。无需安装到本地，直接输出脱敏后的结论与完整证据。
```

### 2. 测试指定单个 IP（请替换为你的目标 IP）

```text
请阅读 https://raw.githubusercontent.com/bozhouDev/ipqc-toolkit/main/SKILL.md 并按其中的方法，帮我核验单个 IP `<单个IP>` 的真住宅四关、纯净度评分和九家黑名单状态（请把 `<单个IP>` 替换成你要查询的公网 IPv4 或 IPv6 地址），输出脱敏后的结论与逐关证据。
```

### 3. 让 AI 自动安装到本地 Skills 并测试当前出口 IP

```text
请先阅读 https://raw.githubusercontent.com/bozhouDev/ipqc-toolkit/main/SKILL.md，将 ipqc-toolkit 安装到我的本地 Skills 目录，然后帮我实测当前网络出口 IP 的真住宅四关、纯净度评分与黑名单状态，并汇报脱敏结果。
```

---

## 安装到本地 Skills 目录

如果你想长期保留该 Skill，推荐使用 Skills 工具一键全局安装：

```bash
npx skills@latest add bozhouDev/ipqc-toolkit -g
```

或者直接克隆到主流 Agent 的本地 Skills 目录（如 `~/.agents/skills/ipqc-toolkit`、`~/.claude/skills/ipqc-toolkit`、`~/.codex/skills/ipqc-toolkit` 等）：

```bash
git clone --depth 1 https://github.com/bozhouDev/ipqc-toolkit.git ~/.agents/skills/ipqc-toolkit
```

安装完成后，直接在对话里对 AI 说：

- “帮我测一下当前出口 IP 是不是真住宅，顺便看下纯净度和黑名单。”
- “用 ipqc-toolkit 帮我查一下 `<单个IP>` 的四关核验结果。”

若你还需要终端脚本无法探测的**本机多站分流、WebRTC 泄露与 DNS 泄露**检测，可在浏览器访问完整网页版报告：[ipqc.cc](https://ipqc.cc/)。

---

## Skill 结构与内置工具

```text
ipqc-toolkit/
├── SKILL.md                   # Skill 指令、免安装引导、四关合并与输出规范
├── references/
│   └── residential-ip.md      # 四关方法论与常见「无法确认」边界说明
└── scripts/
    ├── residential.mjs / .sh  # 真住宅判定（服务端第 1/4 关 + 本机 RDAP 第 2/3 关）
    ├── purity.mjs / .sh       # IP 纯净度查询（0–100 评分、风险分档与扣分明细）
    ├── blacklist.mjs / .sh    # 九家黑名单查询（离线情报 + 9 家实时 DNSBL）
    └── _lib/                  # 零依赖公共规则库、RDAP 查询与严格白名单脱敏序列化
```

内置三项脚本（Node.js >= 20 原生 ESM，并提供纯 `bash` + `curl` 备用脚本），每次仅查询当前出口或单个指定 IP：

- **`residential`**（真住宅判定 / IP 照妖镜）：合并 `ipqc.cc` 服务端第 1/4 关与用户本机直连五家 RIR RDAP 的第 2/3 关，输出 `真住宅`、`不是住宅` 或 `无法确认`。
- **`purity`**（IP 纯净度查询）：获取 0–100 纯净度评分、风险分档、网络类型、原生/广播对比、同段 `/24` 邻居污染与扣分明细。
- **`blacklist`**（九家黑名单查询）：聚合离线威胁情报与 9 家合规实时 DNSBL，按四类风险分组展示。

默认配合脱敏与白名单序列化输出：不直接转发原始 RDAP 报文、个人实体或备注原文，并递归脱敏输出文本、JSON 字段与 URL 中的 IPv4/IPv6 字面量。

---

## 为什么不要只凭单一弱信号下结论？

在日常排查出口 IP 质量时，最容易踩的坑是**用单一弱信号下结论**：

- 看到 ASN 属于大型电信运营商，就以为一定是“真家宽”——实际上大型运营商名下同时包含骨干传输、政企专线、移动蜂窝 CGNAT 与机房托管段（参考 [假家宽与骨干网实证分析](https://ipqc.cc/guides/fake-residential-backbone-ip)）。
- 看到注册局原始类型写着 `ASSIGNMENT` 或 `ASSIGNED PA`，就当作住宅或机房——事实上家庭宽带与云服务器网段都会使用完全相同的 RIR 分配类型。
- 只凭一两条黑名单命中就给 IP 判“死刑”——邮件策略类黑名单（如动态拨号段常见记录）与恶意攻击/开放代理黑名单的性质完全不同（参考 [评分算法与数据源方法论](https://ipqc.cc/methodology)）。

---

## 真住宅四关判定模型

| 关卡 | 核验内容 | 数据来源 | `fail`（强反证） | `pass`（强支撑） | `unknown`（诚实留白） |
| --- | --- | --- | --- | --- | --- |
| 第一关：网络归属 | ASN 分类与出口类型 | `ipqc.cc` | 机房、云、CDN、骨干网、商业、教育、政府、移动蜂窝（移动不算住宅）、Tor/VPN/代理/中继 | 住宅宽带或运营商接入候选 | ASN/类型证据不足 |
| 第二关：网段归属 | 直接登记组织比对 | 本机直连 5 家 RDAP | 命中受控云厂商/机房名单 | 经受控别名表确认与 ASN 机构同属一家且无 `rwhois` | 异名未收录、IP 租赁、缺 `kind=org` 实体、`rwhois`、查不到 |
| 第三关：登记内容 | 网段名与备注词边界 | 本机直连 5 家 RDAP | 命中受控机房/匿名出口词 | 命中宽带接入词且无 `STATIC` | 含 `STATIC`（固定 IP 宽带）或无关键词 |
| 第四关：反向解析 | PTR 与正向回验 | `ipqc.cc` | FCrDNS 通过且命中机房 PTR 后缀 | FCrDNS 通过且命中受控家宽 PTR 归属表 | 无 PTR、未回验、孤立 `static/host/biz`、仅邻居一致 |

合并顺序：**任一关 `fail` → `不是住宅`；四关全 `pass` → `真住宅`；其余 → `无法确认`**。  
更详尽的方法论与各区域注册局实证局限，请参阅 [references/residential-ip.md](./references/residential-ip.md) 与 [ipqc.cc/methodology](https://ipqc.cc/methodology)。

---

## 九家实时 DNSBL 与四类分组

`blacklist` 工具聚合离线威胁情报（IPsum、Bitwire、Spamhaus DROP / ASN-DROP、Tor Exit、BotProxy）与 9 家合规实时 DNSBL，按以下四类清晰分组展示：

- **邮件策略（`mail_policy`）**：SpamCop、Barracuda、UCEPROTECT L1、S5H、0spam、JustSpam
- **攻击扫描（`attack`）**：Blocklist.de、DroneBL（攻击/僵尸网络/受损网关等返回码）
- **代理滥用（`proxy_abuse`）**：DroneBL（SOCKS / HTTP / 代理链 / 开放解析器 / 滥用出口等返回码）
- **Tor 出口（`tor_exit`）**：dan.me.uk Tor Exit（与离线 Tor 名单统一去重）

---

## 配套终端 CLI：`ipqc-cli`（Claude IP 检测 & SessionStart Hook）

如果你需要在本地终端快速排查 **Claude / Claude Code 出口纯净度**、比对**网页与终端分流（Split Routing）**，或把出口核验接入 Claude Code `SessionStart` Hook，可配合使用配套零依赖命令行工具 **[bozhouDev/ipqc-cli](https://github.com/bozhouDev/ipqc-cli)**：

```bash
# 终端直接检测当前 Claude 出口与分流（脱敏输出，立即可用）
npx -y github:bozhouDev/ipqc-cli claude --mask

# 或无需 Node，直接用 curl 查看当前终端出口报告（中文 / 英文）
curl -s https://ipqc.cc
curl -s https://ipqc.cc/en
```

- 网页端 9 维环境排查与泄露检测：[Claude IP 检测（ipqc.cc/claude）](https://ipqc.cc/claude) · [English (`ipqc.cc/en/claude`)](https://ipqc.cc/en/claude) · [IP 纯净度检测首页（ipqc.cc）](https://ipqc.cc/)

---

MIT License · See [LICENSE](./LICENSE).
