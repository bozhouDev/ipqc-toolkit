# 真住宅 IP 四关判定方法与局限说明

> 参考来源：[IPQC 首页](https://ipqc.cc/) · [评分与数据源方法论](https://ipqc.cc/methodology) · [假家宽与骨干网实证分析](https://ipqc.cc/guides/fake-residential-backbone-ip)

判定一个 IP 是否属于“真实家庭宽带（住宅 IP）”，只看 ASN 名称、地区码或单个反向解析域名都会产生大量误判。`ipqc-toolkit` 采用**四关独立核验**与**强证据优先**的保守合并原则：只有在网络归属、网段归属、登记内容、反向解析四个层面同时满足条件时，才给出 `真住宅`；只要任一层面出现明确反证即判 `不是住宅`；只要缺少足够强证据就诚实给出 `无法确认`。

---

## 一、四关数据源与判定逻辑

### 第一关：网络归属（服务端离线与在线信誉库）

- **数据来源**：`ipqc.cc` 工具接口提供的 ASN 归属、网络类型分类、ASN 宣告规模与分配日期、骨干转接 ASN 列表，以及 Tor / 商业 VPN / 开放代理 / Apple Private Relay / 移动蜂窝标记。
- **判定标准**：
  - `fail`：数据中心/云厂商、商业专线、教育科研网、政府机构网、纯骨干转接网络、隐私中继、Tor 出口、商业 VPN 共享出口、开放代理、内网/保留地址，以及**移动蜂窝网络（移动网络不算住宅，蜂窝出口通常为跨区域 CGNAT 大池共享）**。
  - `pass`：明确归属住宅宽带运营商，或处于运营商接入候选段（`运营商网络 · 未确认家宽`）。
  - `unknown`：缺少 ASN 归属或无法确定网络角色。

### 第二关：网段归属（本机直连五家 RIR RDAP）

- **数据来源**：脚本依据 IANA CC0 RDAP Bootstrap 路由表，从**用户本机**直接向五家区域互联网注册管理机构（ARIN、RIPE、APNIC、LACNIC 含巴西 `rdap.registro.br` 307 跳转、AFRINIC）发起 RDAP 查询。
- **核心约束**：只提取直接挂在当前 IP 网段下、且 `role=registrant` 与 vCard `kind=org` 的组织实体，绝不读取或保存个人联系人、邮箱、电话、地址或原始 JSON。
- **判定标准**：
  - `fail`：直接登记机构命中受控**云厂商 / 机房名单**（每条均附公开出处）。
  - `pass`：直接登记机构与第一关 ASN 机构名经受控**家宽运营商别名表**（或剔除标准法律后缀后的精确归一化）确认为同一家运营商（例如 `Comcast IP Services, L.L.C.` ↔ `Comcast Cable Communications`），且不存在 `rwhois` 下级再分配线索。
  - `unknown`：异名但未收录在受控名单、存在 `rwhois` 下级再分配线索、命中受控 IP 租赁名单（仅作提示）、缺少 `kind=org` 直接登记机构，或注册局暂时不可用/限速（HTTP 429）。

### 第三关：登记内容（本机直连 RDAP 词边界提取）

- **数据来源**：从本机 RDAP 返回的网段名称（`name`）与备注字段在内存中按**完整词边界**抽取脱敏关键词标签，随即丢弃备注原文（绝不保留或输出原文）。
- **判定标准**：
  - `fail`：命中受控机房与匿名出口词（如 `DATACENTER`、`HOSTING`、`CLOUD`、`VPS`、`DEDICATED`、`COLOCATION`、`PROXY`、`VPN`、`TOR` 等）。
  - `pass`：命中宽带接入词（如 `CPE`、`BROADBAND`、`DYNAMIC`、`POOL`、`DSL`、`ADSL`、`VDSL`、`FTTH`、`FIBER`、`RESIDENTIAL`、`CABLE`、`DIALUP`、`HOME` 等），且既无机房词也无 `STATIC`。
  - `unknown`：同时含 `STATIC`（明确标注为 **固定 IP 宽带**）、仅含 `STATIC`、或未命中任何有效词标签。

### 第四关：反向解析（服务端 FCrDNS + 受控 PTR 归属）

- **数据来源**：`ipqc.cc` 服务端执行 PTR 查询与正向 `A` / `AAAA` 回验（FCrDNS），并结合受控运营商家宽 PTR 归属表、受控机房 PTR 后缀表及可选同 `/24` 邻居 PTR 抽样（仅 IPv4）。
- **判定标准**：
  - `fail`：PTR 通过正向回验，且域名后缀在完整 DNS 标签边界上命中受控云厂商/机房 PTR 后缀表。
  - `pass`：PTR 通过正向回验，且命中受控运营商家宽 PTR 归属表（同时拒绝基础设施关键字与未登记的孤立片段）。
  - `unknown`：无 PTR（`NXDOMAIN`）、未通过正向回验、仅含孤立 `static` / `host` / `biz` 标签、或仅存在同段邻居模板一致（邻居抽样只作上下文说明，绝不单独通过或否决）。

---

## 二、为什么大量真实线路会诚实落入 `"无法确认"`？

按上述四关严格合并后，实际网络中有相当比例的普通宽带与合规商业线路会得出 `无法确认`，这不是工具失效，而是公开证据本身的边界：

1. **大量真实宽带没有 PTR 反向解析（第四关 `unknown`）**：许多地区的 FTTH/PPPoE 家庭宽带并未给终端动态 IP 池配置 PTR 记录，或只配置了无法可靠反查归属的通用主机名，第四关无法伪造通过。
2. **不同区域注册局的实体结构差异（第二关 `unknown`）**：
   - **RIPE**：很多网段的 `role=registrant` 挂接的是维护者对象（`kind=individual`）而非组织实体（`kind=org`），按规则不会把个人维护者当作直接登记机构。
   - **APNIC**：部分分配段在 RDAP `entities` 中仅提供 `abuse`、`administrative` 与 `technical`，完全缺少 `registrant` 角色。
   - **LACNIC / Registro.br**：部分网段 `name` 仅填写数字 AS 号或 IP 范围字符串，不包含语义化接入词。
3. **`rwhois` 下级再分配不可穿透（第二关 `unknown`）**：部分上游大型运营商（如直接分配的大块 IP）将客户再分配信息放在下级 `rwhois` 服务中；RDAP 层只记录上游母块，在未展开下级记录前不能武断归类。
4. **运营商子公司或历史并购异名（第二关 `unknown`）**：ASN 登记主体与网段登记主体名称不同且尚未进入受控别名表时，规则宁可保守记为 `unknown`，也不按模糊子串强行合并。
5. **固定 IP 宽带（第三关 `unknown`）**：例如登记名同时包含 `BROADBAND` 与 `STATIC`，表明其属于固定分配的宽带段而非典型动态家庭宽带池，无法仅凭登记字段确认是否个人住宅使用。
6. **登记字段缺乏关键词或注册局限流（第二/三关 `unknown`）**：部分网段仅标注 `ASSIGNMENT` 或 `ASSIGNED PA`（家宽与机房都常用同一分配类型，属于弱信号），或者遇到注册局 `HTTP 429` / 超时，脚本会遵守 `Retry-After` 退避，并附官方查询链接供人工复核。

---

## 三、延伸核验

- 若需查看完整图文报告与各关原始对照依据，可访问 [ipqc.cc](https://ipqc.cc/)。
- 若需核对黑名单分类规则、DNSBL 计分权重及开源数据集署名，请参阅 [ipqc.cc/methodology](https://ipqc.cc/methodology)。
- 若需了解骨干网 ASN 与假家宽的实证样本，请参阅 [ipqc.cc/guides/fake-residential-backbone-ip](https://ipqc.cc/guides/fake-residential-backbone-ip)。
