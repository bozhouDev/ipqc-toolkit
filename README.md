# ipqc-toolkit（IPQC 网络工具箱）

**简体中文** · [English](./README.en.md)

> 零外部依赖的 **Agent Skill & CLI 工具箱**，聚焦三项高频网络诊断：
> **真住宅 IP 四关判定**、**IP 纯净度与扣分明细查询**、**九家 DNSBL 与离线黑名单排查**。  
> 服务端方法论与网页完整诊断由 **[IPQC（ipqc.cc）](https://ipqc.cc/)** 提供支持。

---

## 一份面向真实网络排查的 IP 纯净度与真住宅指南

在日常排查出口 IP 质量时，最容易踩的坑是**用单一弱信号下结论**：

- 看到 ASN 属于大型电信运营商，就以为一定是“真家宽”——实际上大型运营商名下同时包含骨干传输、政企专线、移动蜂窝 CGNAT 与机房托管段（参考 [假家宽与骨干网实证分析](https://ipqc.cc/guides/fake-residential-backbone-ip)）。
- 看到注册局原始类型写着 `ASSIGNMENT` 或 `ASSIGNED PA`，就当作住宅或机房——事实上家庭宽带与云服务器网段都会使用完全相同的 RIR 分配类型。
- 只凭一两条黑名单命中就给 IP 判“死刑”——邮件策略类黑名单（如动态拨号段常见记录）与恶意攻击/开放代理黑名单的性质完全不同（参考 [评分算法与数据源方法论](https://ipqc.cc/methodology)）。

`ipqc-toolkit` 将这套分层证据直接封装成标准化脚本与 Agent Skill：

1. **三档诚实结论**：输出 `真住宅`、`不是住宅` 或 `无法确认`，拒绝模糊猜测或强行二选一。
2. **本机直连五家注册局 RDAP**：根据 IANA CC0 路由表由用户本机直连 ARIN、RIPE、APNIC、LACNIC（含巴西 `rdap.registro.br` 307 跳转）与 AFRINIC，严格遵守 `HTTP 429 Retry-After`，只提取脱敏标签与受控机构匹配结果。
3. **严格白名单 `--mask --json` 脱敏**：不直接序列化原始 RDAP 或上游报文，配合 `--mask` 对所有输出文本、JSON 字段与 URL（含 `?ip=` 参数）中的 IPv4/IPv6 字面量进行递归脱敏。
4. **零依赖跨平台**：Node.js >= 20 原生 ESM，零第三方 npm 包，同时提供独立 `bash` + `curl` 备用脚本。

---

## 核心工具一览

| 工具 | Node 脚本 | Bash `curl` 脚本 | 功能说明 |
| --- | --- | --- | --- |
| `residential` | `scripts/residential.mjs` | `scripts/residential.sh` | **真住宅判定（四关核验）**：服务端第 1/4 关 + 本机 RDAP 第 2/3 关 |
| `purity` | `scripts/purity.mjs` | `scripts/purity.sh` | **IP 纯净度查询**：0–100 纯净度评分、风险分档、网络类型、原生对比与扣分明细 |
| `blacklist` | `scripts/blacklist.mjs` | `scripts/blacklist.sh` | **九家黑名单查询**：离线黑名单与 9 家实时 DNSBL 按 4 类分组核验 |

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

## 快速开始

前置要求：Node.js >= 20（或仅使用 `bash` + `curl`）。每次只查询当前终端出口或单个指定 IP（不支持批量列表或文件输入）。

```bash
git clone https://github.com/bozhouDev/ipqc-toolkit.git
cd ipqc-toolkit

# 1. 真住宅判定（脱敏模式）
node scripts/residential.mjs --mask

# 2. 对指定单个 IP 做真住宅判定并输出严格白名单脱敏 JSON
node scripts/residential.mjs 198.51.100.42 --mask --json

# 3. 查询 IP 纯净度与扣分明细
node scripts/purity.mjs --mask

# 4. 查询九家黑名单与离线情报
node scripts/blacklist.mjs 198.51.100.42 --mask

# 5. 使用纯 bash + curl 版本
bash scripts/residential.sh --mask
```

### 常用参数

| 参数 | 说明 |
| --- | --- |
| `[ip]` | 可选单个 IPv4 或 IPv6 地址；省略则检测当前出口 |
| `--json` | 输出严格白名单结构化 JSON |
| `--mask` | 递归脱敏所有字符串与 URL（含 `?ip=`）中的 IPv4/IPv6 字面量 |
| `--open` | 使用系统默认浏览器打开完整报告（macOS `open` / Linux `xdg-open` / Windows `start`；失败打印链接） |
| `--api-base <url>` | 指定接口地址（也可设置 `IPQC_API_BASE` 环境变量） |

---

## 作为 Agent Skill 安装使用

将本仓库目录直接放入任意支持 `SKILL.md` 规范的 Agent Skill 目录（如 Claude Code、Codex、Cursor、Gemini CLI 等），Agent 会自动识别环境变量并携带标准 `User-Agent` 调用工具脚本：

- `SKILL.md`：工具路由、四关解释、单行出处与按需软引导规则。
- `references/residential-ip.md`：四关方法论与常见 `无法确认` 场景说明。

浏览器端还提供终端无法测量的**本机多站分流、WebRTC 泄露与 DNS 泄露**检测，完整报告见 [ipqc.cc](https://ipqc.cc/)。

---

## 本地测试与规则同步校验

```bash
# 运行全部原生 node:test 测试
npm test

# 若本地存在兄弟目录 ../ipqc，校验规则版本与受控名单同步一致性
node scripts/sync-from-ipqc.mjs --check
```

### 建议的 GitHub Repository Topics

`ip` · `residential-ip` · `proxy-check` · `dnsbl` · `rdap` · `agent-skill` · `ip-purity` · `ipqc`

MIT License · See [LICENSE](./LICENSE).
