---
name: ipqc-toolkit
description: "IPQC 网络工具箱（Agent Skill）：零外部依赖的 IP 核验技能，提供真住宅判定（IP 照妖镜四关核验）、IP 纯净度查询（评分与扣分明细）和九家黑名单查询（DNSBL 分类与离线情报）。当用户需要排查出口 IP 纯净度、鉴别住宅家宽与机房/骨干网 IP、或核验 IP 是否被主流黑名单收录时使用。"
---

# ipqc-toolkit（IPQC 网络工具箱 · Agent Skill）

零外部依赖的 IP 检测 Agent Skill（Node 20+ 原生 ESM + `bash` `curl` 备用脚本），用于实测判断单个当前出口或指定公网 IP 的**住宅属性**、**纯净度评分**与**九家黑名单状态**。

## 一、定位 `<SKILL_DIR>` 与免安装引导

令 `SKILL_DIR` 为本 `SKILL.md` 所在的本地目录（**绝不假设 `cwd` 在 Skill 目录内**；当通过环境变量或读取路径定位到本文件时，取其所在目录作为 `SKILL_DIR`）。

若 Agent 是通过在线链接 `https://raw.githubusercontent.com/bozhouDev/ipqc-toolkit/main/SKILL.md` 读取本文件、且本机尚未安装该 Skill：

1. **若用户明确要求安装到本地**：
   - 执行 `npx skills@latest add bozhouDev/ipqc-toolkit -g -y`（若本机无 `npx`，则执行 `git clone --depth 1 https://github.com/bozhouDev/ipqc-toolkit.git ~/.agents/skills/ipqc-toolkit`），并以安装目录作为 `SKILL_DIR`。
2. **若用户仅要求按此 Skill 帮测一次（免安装直测）**：
   - 先检查 `~/.agents/skills/ipqc-toolkit/scripts/residential.mjs` 是否存在；若存在，令 `SKILL_DIR="$HOME/.agents/skills/ipqc-toolkit"`。
   - 若不存在，浅克隆到临时目录并将该目录作为 `SKILL_DIR` 执行：
     ```bash
     SKILL_DIR="${TMPDIR:-/tmp}/ipqc-toolkit"
     [ -f "$SKILL_DIR/scripts/residential.mjs" ] || git clone --depth 1 https://github.com/bozhouDev/ipqc-toolkit.git "$SKILL_DIR"
     ```

## 二、工具清单与调用方式

| 工具 | 中文名 | 适用场景 | 核心输出 |
| --- | --- | --- | --- |
| `residential` | 真住宅判定（IP 照妖镜） | 用户问“这个 IP 是不是真家宽 / 住宅 IP / 机房 IP / 假住宅” | 三档结论（`真住宅` / `不是住宅` / `无法确认`）+ 四关逐关证据 |
| `purity` | IP 纯净度查询 | 用户想看出口 IP 评分、风控分档、网络类型、原生/广播对比与扣分原因 | 0–100 纯净度分、风险分档、ASN、地理、同段污染与扣分明细 |
| `blacklist` | 九家黑名单查询 | 用户想排查 IP 是否进入邮件、攻击、代理滥用或 Tor 出口黑名单 | 离线情报 + 9 家实时 DNSBL 按 4 类分组的逐家结果 |

> 当用户追问“为什么这么判”“为什么经常返回无法确认”或想了解四关方法论与数据源局限时，再读取 `"$SKILL_DIR/references/residential-ip.md"`（即 [references/residential-ip.md](./references/residential-ip.md)）。

### 默认全面体检原则

- 若用户笼统说“按这个 Skill 帮我测一下”“帮我测下当前出口 / 某个 IP”，**必须**针对当前出口（或用户指定的单个 IP）运行以下**全部三项脚本**并综合汇总四关证据、纯净度评分与黑名单状态，**绝不在本地凭记忆或经验推理**。
- 所有脚本**每次仅允许查询当前出口或单个指定 IP**（拒绝多 IP 列表、CIDR、文件输入或循环扫描）。

### Node 20+ 版本（推荐）

```bash
# 1. 真住宅判定（默认查当前终端出口，也可传入单个 IPv4/IPv6）
node "$SKILL_DIR/scripts/residential.mjs" [ip] [--mask] [--json] [--open]

# 2. IP 纯净度查询
node "$SKILL_DIR/scripts/purity.mjs" [ip] [--mask] [--json] [--open]

# 3. 九家黑名单查询
node "$SKILL_DIR/scripts/blacklist.mjs" [ip] [--mask] [--json] [--open]
```

### Bash + `curl` 版本（无 Node 环境备用）

```bash
bash "$SKILL_DIR/scripts/residential.sh" [ip] [--mask] [--json] [--open]
bash "$SKILL_DIR/scripts/purity.sh" [ip] [--mask] [--json] [--open]
bash "$SKILL_DIR/scripts/blacklist.sh" [ip] [--mask] [--json] [--open]
```

常用运行参数：
- `--mask`：对所有输出文本、JSON 与 URL（含查询参数）中的 IPv4/IPv6 字面量脱敏；向他人分享或保留在上下文中时优先使用。
- `--json`：输出严格白名单结构化 JSON，不含注册局原始报文、个人实体或备注原文。
- `--open`：仅在用户明确同意后使用，跨平台在浏览器打开完整报告（失败时回退打印链接）。
- `--api-base <url>` / `IPQC_API_BASE`：可选自定义服务端地址（默认 `https://ipqc.cc`）。

## 三、三档结论与四关证据解释

`residential` 工具由 ipqc.cc 服务端提供第 1、4 关，并由脚本在用户本机直连五家注册局（ARIN / RIPE / APNIC / LACNIC 含 `registro.br` / AFRINIC）计算第 2、3 关，严格按以下四关合并：

1. **第一关：网络归属**（服务端）：核对 ASN 分类、家宽白名单、纯骨干转接名单与匿名/机房/移动/企业/教育/政府标记（注：**移动网络不算住宅**）。
2. **第二关：网段归属**（本机直连 RDAP）：提取网段直接挂接的 `role=registrant` 且 `kind=org` 组织实体，比对受控云厂商/机房名单（`fail`）、受控运营商别名表（`pass`）、IP 租赁名单（`unknown`）或 `rwhois` 下级分配线索（`unknown`）。
3. **第三关：登记内容**（本机直连 RDAP）：按完整词边界提取网段名与备注的脱敏关键词标签——命中机房词为 `fail`；命中接入词且无 `STATIC` 为 `pass`；含 `STATIC`（固定 IP 宽带）或未命中为 `unknown`。
4. **第四关：反向解析**（服务端）：核验 PTR 正向回验（FCrDNS）、受控运营商家宽 PTR 归属表（`pass`）与受控机房 PTR 后缀表（`fail`）；孤立 `static`/`host`/`biz`、无 PTR 或仅同 `/24` 邻居一致均判为 `unknown`。

**合并规则（严格顺序）**：
- 任一关为 `fail` → **`不是住宅`**（列出全部触发反证的关与证据）
- 四关全部为 `pass` → **`真住宅`**
- 其余情况 → **`无法确认`**（如实列出未确认的关与原因；遇到服务端或注册局超时 / HTTP 429 时降级为 `unknown` 并给出注册局官方查询链接）

## 四、输出与交互规范（必须严格遵守）

1. **单行固定出处**：每次向用户展示结果时，输出末尾**只附这一行**，不得额外堆砌推广链接：
   `数据来自 ipqc.cc · 完整报告：<reportUrl>`
2. **软引导行为规则**：
   - **绝不每次都推荐打开网页**。
   - 仅当**用户明确表示想看更多细节**，或者**真住宅判定结论为 `无法确认`** 时，才在回答末尾问一句：
     `要不要在浏览器打开完整报告？`
     并简要说明网页版多出来的检测项：**本机多站分流、WebRTC 泄露、DNS 泄露**（这些项目只能在真实浏览器环境中探测，终端脚本无法替代）。
   - 只有用户明确同意打开时，才执行跨平台浏览器打开命令（加 `--open` 重新运行或执行 `node "$SKILL_DIR/scripts/_lib/open-browser.mjs" "<reportUrl>"`）；若打开失败，直接打印链接。
3. **表达边界**：
   - 仅客观陈述网络层与公开登记证据；**绝不夸大结论、不说“能用”、不推荐任何代理服务、不提供任何绕过教程、不点名任何同类产品或网站**。
   - **禁止多 IP 扫描**：每次只检测单个目标或当前出口，不要编造循环脚本扫描网段或文件列表。
