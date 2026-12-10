/**
 * Pure 4-gate residential IP rule engine for ipqc-toolkit.
 * Mirrors upstream ipqc `src/lib/residential/rules.ts` (Section 2.3 merge order).
 */

import {
  areSameIspOrg,
  buildAllOfficialRegistryUrls,
  extractRegistryKeywordTags,
  matchCuratedCloudHostingOrg,
  matchCuratedHostingPtrSuffix,
  matchCuratedIpLeasingOrg,
  mergeRegistryKeywordTags,
  RULE_BUNDLE_VERSION,
} from './rules-bundle.mjs';

export { RULE_BUNDLE_VERSION };

export const GATE_NAMES = {
  network_attribution: '第一关：网络归属',
  prefix_attribution: '第二关：网段归属',
  registry_content: '第三关：登记内容',
  reverse_dns: '第四关：反向解析',
};

function dedupeTags(values) {
  return [...new Set(values.filter((v) => typeof v === 'string' && v.trim().length > 0))];
}

function activeFlagTags(flags) {
  if (!flags) return [];
  const tags = [];
  if (flags.isBogon) tags.push('bogon');
  if (flags.isTor) tags.push('tor');
  if (flags.isVpn) tags.push('vpn');
  if (flags.isProxy) tags.push('proxy');
  if (flags.isBotProxy) tags.push('bot_proxy');
  if (flags.isRelay) tags.push('relay');
  if (flags.isDatacenter) tags.push('datacenter');
  if (flags.isMobile) tags.push('mobile');
  return tags;
}

export function evaluateGate1NetworkAttribution(input = {}) {
  const gate = 'network_attribution';
  const name = GATE_NAMES[gate];
  const f = input.flags || {};
  const asnLabel = input.asn?.asn
    ? `AS${input.asn.asn}${input.asn.org ? ` (${input.asn.org})` : ''}`
    : input.asn?.org || '未知 ASN';
  const baseTags = dedupeTags([
    input.ipType,
    input.ipTypeReasonCode,
    ...activeFlagTags(f),
  ]);

  if (input.isPrivate || f.isBogon) {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'fail',
      reasonCode: 'private_or_bogon',
      tags: dedupeTags([...baseTags, 'private_or_bogon']),
      summary: '属于内网或 RFC 保留地址，不属于公网住宅宽带',
      evidence: ['RFC 保留/内网地址段'],
    };
  }

  if (f.isTor) {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'fail',
      reasonCode: 'tor_exit',
      tags: baseTags,
      summary: '命中 Tor 匿名出口节点，不属于真实住宅网络',
      evidence: [asnLabel, 'Tor 出口标记'],
    };
  }

  if (f.isVpn) {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'fail',
      reasonCode: 'vpn_exit',
      tags: baseTags,
      summary: '命中商业 VPN 共享出口，不属于真实住宅网络',
      evidence: [asnLabel, 'VPN 出口标记'],
    };
  }

  if (f.isProxy || f.isBotProxy) {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'fail',
      reasonCode: 'proxy_exit',
      tags: baseTags,
      summary: '命中开放代理或代理 Bot 网段，不属于真实住宅网络',
      evidence: [asnLabel, f.isBotProxy ? '代理 Bot 网段' : '开放代理标记'],
    };
  }

  if (input.ipTypeReasonCode === 'apple_private_relay' || f.isRelay) {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'fail',
      reasonCode: 'apple_private_relay',
      tags: baseTags,
      summary: '属于 Apple iCloud 私密转发中继出口，不属于真实住宅网络',
      evidence: [asnLabel, 'Apple Private Relay 隐私中继'],
    };
  }

  if (input.ipTypeReasonCode === 'backbone_transit') {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'fail',
      reasonCode: 'backbone_transit',
      tags: baseTags,
      summary: '属于纯骨干转接/批发传输网络，不直接提供家庭宽带接入',
      evidence: [asnLabel, '纯骨干转接网络'],
    };
  }

  if (input.ipType === 'datacenter' || f.isDatacenter) {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'fail',
      reasonCode: 'datacenter_network',
      tags: baseTags,
      summary: '归属于数据中心/云厂商/CDN 机房网络，不是住宅宽带',
      evidence: [asnLabel, '数据中心/机房网络'],
    };
  }

  if (input.ipType === 'mobile' || f.isMobile) {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'fail',
      reasonCode: 'mobile_network',
      tags: baseTags,
      summary: '移动网络不算住宅（移动蜂窝 CGNAT 共享出口）',
      evidence: [asnLabel, '移动网络不算住宅'],
    };
  }

  if (input.ipType === 'business') {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'fail',
      reasonCode: 'business_network',
      tags: baseTags,
      summary: '归属于商业专线/企业网络，不是个人家庭住宅宽带',
      evidence: [asnLabel, '商业/企业网络'],
    };
  }

  if (input.ipType === 'education') {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'fail',
      reasonCode: 'education_network',
      tags: baseTags,
      summary: '归属于教育/科研机构网络，不是住宅宽带',
      evidence: [asnLabel, '教育科研网络'],
    };
  }

  if (input.ipType === 'government') {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'fail',
      reasonCode: 'government_network',
      tags: baseTags,
      summary: '归属于政府机构网络，不是住宅宽带',
      evidence: [asnLabel, '政府机构网络'],
    };
  }

  if (input.ipType === 'residential') {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'pass',
      reasonCode: 'residential_network',
      tags: baseTags,
      summary: '归属于住宅宽带运营商网络',
      evidence: [asnLabel, '网络类型：住宅家宽'],
    };
  }

  if (input.ipType === 'isp_unverified') {
    return {
      gate,
      gateNumber: 1,
      name,
      status: 'pass',
      reasonCode: 'isp_access_candidate',
      tags: baseTags,
      summary: 'ASN 归属运营商网络（未确认家宽，待后续三关核验）',
      evidence: [asnLabel, '网络类型：运营商网络 · 未确认家宽'],
    };
  }

  return {
    gate,
    gateNumber: 1,
    name,
    status: 'unknown',
    reasonCode: 'unknown_network',
    tags: baseTags,
    summary: 'ASN 归属与网络类型证据不足，无法确认网络归属',
    evidence: [asnLabel, '网络类型未知'],
  };
}

export function evaluateGate2PrefixAttribution(input = {}) {
  const gate = 'prefix_attribution';
  const name = GATE_NAMES[gate];
  const reg = input.registry;

  if (!reg) {
    return {
      gate,
      gateNumber: 2,
      name,
      status: 'unknown',
      reasonCode: 'registry_not_queried',
      tags: ['registry_not_queried'],
      summary: '未获取注册局网段登记信息，无法核对网段归属',
      evidence: ['未查询注册局 RDAP'],
    };
  }

  if (reg.status === 'unsupported') {
    return {
      gate,
      gateNumber: 2,
      name,
      status: 'unknown',
      reasonCode: 'registry_unsupported',
      tags: dedupeTags([reg.registry, 'registry_unsupported']),
      summary: '该网段暂不支持或无法定位对应 RIR 注册局',
      evidence: [
        reg.reason || '无可用注册局路由',
        ...(reg.officialUrl ? [`官方查询链接：${reg.officialUrl}`] : []),
      ],
    };
  }

  if (reg.status === 'unavailable') {
    return {
      gate,
      gateNumber: 2,
      name,
      status: 'unknown',
      reasonCode: 'registry_unavailable',
      tags: dedupeTags([
        reg.registry,
        'registry_unavailable',
        reg.rateLimited ? 'rate_limited' : null,
      ]),
      summary: '注册局暂时查不到（超时、限速或跨域受限），无法核对网段归属',
      evidence: [
        reg.reason || `注册局(${reg.registry})暂不可用`,
        ...(reg.officialUrl ? [`官方查询链接：${reg.officialUrl}`] : []),
      ],
    };
  }

  const directName = reg.directRegistrant?.name ?? null;
  const curatedMatch =
    reg.curatedMatch ??
    (directName
      ? matchCuratedCloudHostingOrg(directName) ?? matchCuratedIpLeasingOrg(directName)
      : null);

  const baseTags = dedupeTags([
    reg.registry,
    reg.rawType,
    curatedMatch ? `curated:${curatedMatch.list}` : null,
    reg.rwhoisHint ? 'rwhois_hint' : null,
  ]);

  if (curatedMatch?.list === 'cloud_hosting') {
    return {
      gate,
      gateNumber: 2,
      name,
      status: 'fail',
      reasonCode: 'curated_cloud_hosting_registrant',
      tags: baseTags,
      summary: `网段直接登记机构命中受控云厂商/机房名单（${curatedMatch.entry}）`,
      evidence: [
        ...(directName ? [`直接登记机构：${directName}`] : []),
        `命中受控名单：${curatedMatch.entry}（来源：${curatedMatch.source}）`,
      ],
    };
  }

  if (curatedMatch?.list === 'ip_leasing') {
    return {
      gate,
      gateNumber: 2,
      name,
      status: 'unknown',
      reasonCode: 'curated_ip_leasing_registrant',
      tags: baseTags,
      summary: `网段直接登记机构命中受控 IP 租赁名单（${curatedMatch.entry}），仅作提示，无法确认实际用途`,
      evidence: [
        ...(directName ? [`直接登记机构：${directName}`] : []),
        `命中 IP 租赁名单：${curatedMatch.entry}（来源：${curatedMatch.source}）`,
      ],
    };
  }

  if (reg.rwhoisHint) {
    return {
      gate,
      gateNumber: 2,
      name,
      status: 'unknown',
      reasonCode: 'rwhois_subdelegation_hint',
      tags: baseTags,
      summary: '注册局指向下级 rwhois 进一步分配，当前记录不足以确认终端归属',
      evidence: [
        ...(directName ? [`上级登记机构：${directName}`] : []),
        '存在 rwhois 下级分配线索',
      ],
    };
  }

  if (!directName) {
    return {
      gate,
      gateNumber: 2,
      name,
      status: 'unknown',
      reasonCode: 'missing_direct_registrant',
      tags: dedupeTags([...baseTags, 'missing_direct_registrant']),
      summary: '注册局记录未提供直接挂接的组织登记实体（可能是普通再分配）',
      evidence: [reg.rawType ? `原始类型：${reg.rawType}` : '无 directRegistrant'],
    };
  }

  const asnOrg = input.asn?.org ?? null;
  if (!asnOrg) {
    return {
      gate,
      gateNumber: 2,
      name,
      status: 'unknown',
      reasonCode: 'missing_asn_org',
      tags: dedupeTags([...baseTags, 'missing_asn_org']),
      summary: '缺少 ASN 机构名，无法与网段直接登记机构比对',
      evidence: [`直接登记机构：${directName}`],
    };
  }

  const sameOrg = areSameIspOrg(asnOrg, directName);
  if (sameOrg.matched) {
    return {
      gate,
      gateNumber: 2,
      name,
      status: 'pass',
      reasonCode:
        sameOrg.via === 'alias_table'
          ? 'registrant_matches_asn_alias'
          : 'registrant_matches_asn_exact',
      tags: dedupeTags([...baseTags, sameOrg.via]),
      summary:
        sameOrg.via === 'alias_table'
          ? `经受控运营商别名表确认网段登记机构与 ASN 机构同属 ${sameOrg.canonicalName}`
          : '网段直接登记机构与 ASN 机构名称一致',
      evidence: [
        `ASN 机构：${asnOrg}`,
        `直接登记机构：${directName}`,
        ...(sameOrg.source ? [`别名出处：${sameOrg.source}`] : []),
      ],
    };
  }

  return {
    gate,
    gateNumber: 2,
    name,
    status: 'unknown',
    reasonCode: 'registrant_mismatch_not_curated',
    tags: dedupeTags([...baseTags, 'org_mismatch']),
    summary: '网段直接登记机构与 ASN 机构不一致且未收录于受控别名表或机房名单',
    evidence: [`ASN 机构：${asnOrg}`, `直接登记机构：${directName}`],
  };
}

export function evaluateGate3RegistryContent(input = {}) {
  const gate = 'registry_content';
  const name = GATE_NAMES[gate];
  const reg = input.registry;

  if (!reg) {
    return {
      gate,
      gateNumber: 3,
      name,
      status: 'unknown',
      reasonCode: 'registry_not_queried',
      tags: ['registry_not_queried'],
      summary: '未获取注册局登记内容，无法核验网段名与备注关键词',
      evidence: ['未查询注册局 RDAP'],
    };
  }

  if (reg.status === 'unsupported') {
    return {
      gate,
      gateNumber: 3,
      name,
      status: 'unknown',
      reasonCode: 'registry_unsupported',
      tags: dedupeTags([reg.registry, 'registry_unsupported']),
      summary: '该网段暂不支持注册局查询，无法核验登记内容关键词',
      evidence: [
        reg.reason || '无可用注册局路由',
        ...(reg.officialUrl ? [`官方查询链接：${reg.officialUrl}`] : []),
      ],
    };
  }

  if (reg.status === 'unavailable') {
    return {
      gate,
      gateNumber: 3,
      name,
      status: 'unknown',
      reasonCode: 'registry_unavailable',
      tags: dedupeTags([
        reg.registry,
        'registry_unavailable',
        reg.rateLimited ? 'rate_limited' : null,
      ]),
      summary: '注册局暂时查不到，无法核验网段名与备注关键词',
      evidence: [
        reg.reason || `注册局(${reg.registry})暂不可用`,
        ...(reg.officialUrl ? [`官方查询链接：${reg.officialUrl}`] : []),
      ],
    };
  }

  const netnameTags = extractRegistryKeywordTags(reg.name);
  const merged = mergeRegistryKeywordTags(reg.keywordTags, netnameTags);
  const tags = dedupeTags([
    reg.registry,
    ...merged.hosting.map((k) => `hosting:${k}`),
    ...merged.access.map((k) => `access:${k}`),
    ...merged.static.map((k) => `static:${k}`),
  ]);

  if (merged.hosting.length > 0) {
    return {
      gate,
      gateNumber: 3,
      name,
      status: 'fail',
      reasonCode: 'registry_hosting_keywords',
      tags,
      summary: `登记网段名或备注命中受控机房关键词（${merged.hosting.join(', ')}）`,
      evidence: [
        ...(reg.name ? [`网段名：${reg.name}`] : []),
        `机房词标签：${merged.hosting.join(', ')}`,
      ],
    };
  }

  if (merged.access.length > 0 && merged.static.length > 0) {
    return {
      gate,
      gateNumber: 3,
      name,
      status: 'unknown',
      reasonCode: 'registry_static_broadband',
      tags,
      summary: `固定 IP 宽带：登记内容同时包含接入词（${merged.access.join(', ')}）与 STATIC 静态标记，无法单独确认为动态家宽`,
      evidence: [
        ...(reg.name ? [`网段名：${reg.name}`] : []),
        `接入词标签：${merged.access.join(', ')}`,
        `静态标记：${merged.static.join(', ')}`,
      ],
    };
  }

  if (merged.access.length > 0) {
    return {
      gate,
      gateNumber: 3,
      name,
      status: 'pass',
      reasonCode: 'registry_access_keywords',
      tags,
      summary: `登记内容命中宽带接入词（${merged.access.join(', ')}）且无机房或静态标记`,
      evidence: [
        ...(reg.name ? [`网段名：${reg.name}`] : []),
        `接入词标签：${merged.access.join(', ')}`,
      ],
    };
  }

  if (merged.static.length > 0) {
    return {
      gate,
      gateNumber: 3,
      name,
      status: 'unknown',
      reasonCode: 'registry_static_only',
      tags,
      summary: '固定 IP 宽带或商业静态网段：登记内容仅命中 STATIC 标记',
      evidence: [
        ...(reg.name ? [`网段名：${reg.name}`] : []),
        `静态标记：${merged.static.join(', ')}`,
      ],
    };
  }

  return {
    gate,
    gateNumber: 3,
    name,
    status: 'unknown',
    reasonCode: 'registry_no_keyword_match',
    tags: dedupeTags([...tags, 'no_keyword_match']),
    summary: '网段名与备注词标签均未命中受控机房词或接入词',
    evidence: [reg.name ? `网段名：${reg.name}` : '无明显关键词标签'],
  };
}

export function evaluateGate4ReverseDns(input = {}) {
  const gate = 'reverse_dns';
  const name = GATE_NAMES[gate];
  const ptr = input.ptr;
  const neighborNote = input.neighborPtr?.applicable
    ? `同段邻居 PTR 样本 ${input.neighborPtr.found}/${input.neighborPtr.sampled} 有记录，同模板 ${input.neighborPtr.sameTemplate} 个（仅作说明，不单独判定）`
    : null;

  const baseTags = dedupeTags([
    ptr?.status ? `ptr:${ptr.status}` : 'ptr:none',
    ptr?.forwardConfirmed ? 'fcrdns' : null,
    ptr?.ownershipVerified ? 'ownership_verified' : null,
    input.neighborPtr?.applicable ? 'neighbor_sampled' : null,
  ]);

  if (!ptr || ptr.status === 'not_queried') {
    return {
      gate,
      gateNumber: 4,
      name,
      status: 'unknown',
      reasonCode: 'ptr_not_queried',
      tags: baseTags,
      summary: '未查询 PTR 反向解析记录',
      evidence: neighborNote ? [neighborNote] : ['未查询 PTR'],
    };
  }

  if (ptr.status === 'error') {
    return {
      gate,
      gateNumber: 4,
      name,
      status: 'unknown',
      reasonCode: 'ptr_error',
      tags: baseTags,
      summary: 'PTR 反向解析查询失败或超时',
      evidence: neighborNote ? [neighborNote] : ['PTR 查询失败'],
    };
  }

  if (ptr.status === 'nxdomain' || !ptr.hostname) {
    return {
      gate,
      gateNumber: 4,
      name,
      status: 'unknown',
      reasonCode: 'ptr_missing',
      tags: baseTags,
      summary: '无 PTR 反向解析记录',
      evidence: neighborNote ? ['NXDOMAIN（无 PTR）', neighborNote] : ['NXDOMAIN（无 PTR）'],
    };
  }

  const hostingPtrMatch = ptr.forwardConfirmed
    ? matchCuratedHostingPtrSuffix(ptr.hostname)
    : null;
  if (ptr.forwardConfirmed && hostingPtrMatch) {
    return {
      gate,
      gateNumber: 4,
      name,
      status: 'fail',
      reasonCode: 'ptr_hosting_suffix',
      tags: dedupeTags([...baseTags, `hosting_ptr:${hostingPtrMatch.provider}`]),
      summary: `PTR 正向回验通过且后缀命中受控云厂商/机房域名（${hostingPtrMatch.suffix}）`,
      evidence: [
        `命中受控后缀：${hostingPtrMatch.suffix}（${hostingPtrMatch.provider}，来源：${hostingPtrMatch.source}）`,
        'FCrDNS 正向回验通过',
        ...(neighborNote ? [neighborNote] : []),
      ],
    };
  }

  if (ptr.ownershipVerified) {
    return {
      gate,
      gateNumber: 4,
      name,
      status: 'pass',
      reasonCode: 'ptr_ownership_verified',
      tags: baseTags,
      summary: 'PTR 通过正向回验且归属受控宽带运营商域名',
      evidence: [
        'FCrDNS 正向回验通过',
        '受控运营商家宽 PTR 归属验证通过',
        ...(ptr.template ? [`模板：${ptr.template}`] : []),
        ...(neighborNote ? [neighborNote] : []),
      ],
    };
  }

  if (!ptr.forwardConfirmed) {
    return {
      gate,
      gateNumber: 4,
      name,
      status: 'unknown',
      reasonCode: 'ptr_forward_unconfirmed',
      tags: baseTags,
      summary: '存在 PTR 记录但未通过正向 A/AAAA 回验，无法作为可靠归属依据',
      evidence: [
        '未通过 FCrDNS 正向回验',
        ...(neighborNote ? [neighborNote] : []),
      ],
    };
  }

  const hasStaticHostBizInHostname = /(?:^|[.-])(?:static|host|biz)(?:$|[.-])/i.test(
    ptr.hostname,
  );
  if (ptr.keywordHits?.staticBusiness?.length || hasStaticHostBizInHostname) {
    const labelList = ptr.keywordHits?.staticBusiness?.length
      ? ptr.keywordHits.staticBusiness.join(', ')
      : 'static/host/biz';
    return {
      gate,
      gateNumber: 4,
      name,
      status: 'unknown',
      reasonCode: 'ptr_ambiguous_static_keywords',
      tags: dedupeTags([...baseTags, 'static_host_biz']),
      summary: `PTR 含孤立静态/通用标识（${labelList}）且未命中受控归属表，无法确认住宅属性`,
      evidence: [
        `弱标识：${labelList}`,
        ...(neighborNote ? [neighborNote] : []),
      ],
    };
  }

  return {
    gate,
    gateNumber: 4,
    name,
    status: 'unknown',
    reasonCode: 'ptr_ownership_unverified',
    tags: baseTags,
    summary: 'PTR 未命中受控运营商家宽归属表（仅凭常规主机名或邻居一致数不单独通过）',
    evidence: [
      'FCrDNS 正向回验通过，但未收录于受控运营商家宽 PTR 归属表',
      ...(ptr.template ? [`模板：${ptr.template}`] : []),
      ...(neighborNote ? [neighborNote] : []),
    ],
  };
}

/**
 * Merge 4 gates strictly in Section 2.3 order:
 * 1. Any fail -> 「不是住宅」
 * 2. All 4 pass -> 「真住宅」
 * 3. Otherwise -> 「无法确认」
 */
export function mergeFourGates(gates) {
  const ordered = [
    gates.networkAttribution,
    gates.prefixAttribution,
    gates.registryContent,
    gates.reverseDns,
  ];

  const failed = ordered.filter((g) => g.status === 'fail');
  const unknown = ordered.filter((g) => g.status === 'unknown');
  const passed = ordered.filter((g) => g.status === 'pass');

  let verdict;
  let summary;

  if (failed.length > 0) {
    verdict = '不是住宅';
    summary = `已触发反证（${failed.map((g) => `${g.name}：${g.summary}`).join('；')}）`;
  } else if (passed.length === 4) {
    verdict = '真住宅';
    summary = '四关核验全部通过：网络归属、网段归属、登记内容与反向解析均符合住宅宽带证据';
  } else {
    verdict = '无法确认';
    summary = `暂缺足够强证据（未确认项：${unknown.map((g) => `${g.name}：${g.summary}`).join('；')}）`;
  }

  return {
    ruleBundleVersion: RULE_BUNDLE_VERSION,
    verdict,
    gates: {
      networkAttribution: gates.networkAttribution,
      prefixAttribution: gates.prefixAttribution,
      registryContent: gates.registryContent,
      reverseDns: gates.reverseDns,
    },
    failedGates: failed.map((g) => g.gate),
    unknownGates: unknown.map((g) => g.gate),
    passedGates: passed.map((g) => g.gate),
    summary,
  };
}

export function evaluateFourGates(input = {}) {
  return mergeFourGates({
    networkAttribution: evaluateGate1NetworkAttribution(input),
    prefixAttribution: evaluateGate2PrefixAttribution(input),
    registryContent: evaluateGate3RegistryContent(input),
    reverseDns: evaluateGate4ReverseDns(input),
  });
}

export function makeDegradedGate(gateKey, gateNumber, reasonCode, summary, evidence, tags = []) {
  return {
    gate: gateKey,
    gateNumber,
    name: GATE_NAMES[gateKey],
    status: 'unknown',
    reasonCode,
    tags: dedupeTags(tags),
    summary,
    evidence: Array.isArray(evidence) ? evidence : [String(evidence || summary)],
  };
}

export function fallbackRegistryLinksList(ip, officialRegistryUrls) {
  const map = officialRegistryUrls || buildAllOfficialRegistryUrls(ip);
  return Object.entries(map).map(([reg, url]) => `${reg}: ${url}`);
}
