#!/usr/bin/env node
/**
 * ipqc-toolkit tool 1: `residential` (真住宅判定 / IP 照妖镜)
 * Fetches Gate 1 & Gate 4 from `${IPQC_API_BASE}/api/tools/v1/residential`,
 * executes client-local direct 5-RIR RDAP for Gate 2 & Gate 3,
 * merges all 4 gates strictly per Section 2.3 order, and prints masked/whitelisted output.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectAgent, TOOLKIT_VERSION } from './_lib/agent-detect.mjs';
import { fetchIpqcToolEndpoint } from './_lib/api-client.mjs';
import { parseToolCliArgs } from './_lib/cli-args.mjs';
import { buildResidentialJsonPayload, maskStringIps } from './_lib/mask-serialize.mjs';
import { openBrowser } from './_lib/open-browser.mjs';
import { lookupLocalRdap } from './_lib/rdap-local.mjs';
import {
  evaluateGate1NetworkAttribution,
  evaluateGate2PrefixAttribution,
  evaluateGate3RegistryContent,
  evaluateGate4ReverseDns,
  fallbackRegistryLinksList,
  GATE_NAMES,
  makeDegradedGate,
  mergeFourGates,
  RULE_BUNDLE_VERSION,
} from './_lib/residential-rules.mjs';
import { buildAllOfficialRegistryUrls, isPrivateOrReservedIp } from './_lib/rules-bundle.mjs';

const HELP_TEXT = `ipqc-toolkit residential v${TOOLKIT_VERSION} — 真住宅判定（4 关核验）
Usage:
  node scripts/residential.mjs [ip] [options]

Options:
  --json               输出严格白名单结构化 JSON
  --mask               脱敏所有输出文本与 URL 中的 IPv4 / IPv6 字面量
  --open               尝试在系统默认浏览器打开完整报告（失败时打印链接）
  --api-base <url>     覆盖 ipqc API 地址（默认读取 IPQC_API_BASE 或 https://ipqc.cc）
  --timeout <ms>       覆盖请求超时时间（毫秒）
  -h, --help           显示帮助
  -v, --version        显示版本
`;

function normalizeServerGate(serverGate, fallbackFn, input) {
  if (
    serverGate &&
    typeof serverGate === 'object' &&
    (serverGate.status === 'pass' || serverGate.status === 'fail' || serverGate.status === 'unknown')
  ) {
    const computed = fallbackFn(input);
    return {
      gate: serverGate.gate || computed.gate,
      gateNumber: serverGate.gateNumber || computed.gateNumber,
      name: serverGate.name || computed.name,
      status: serverGate.status,
      reasonCode: serverGate.reasonCode || computed.reasonCode,
      tags: Array.isArray(serverGate.tags) ? serverGate.tags : computed.tags,
      summary: serverGate.summary || computed.summary,
      evidence: Array.isArray(serverGate.evidence) ? serverGate.evidence : computed.evidence,
    };
  }
  return fallbackFn(input);
}

function buildFallbackReportUrl(ip, agent) {
  const url = new URL('https://ipqc.cc/');
  if (ip) url.searchParams.set('ip', ip);
  url.searchParams.set('ref', 'ipqc-toolkit');
  url.searchParams.set('agent', agent || 'unknown');
  return url.toString();
}

export function formatResidentialText(payload, rawContext = {}) {
  const maskOpts = { knownIp: rawContext.targetIp || null };
  const maybeMask = (s) => (rawContext.mask ? maskStringIps(s, maskOpts) : s);
  const displayIp = rawContext.targetIp ? maybeMask(rawContext.targetIp) : '未获取（接口暂不可用）';

  const lines = [
    `[IPQC 真住宅判定] 目标 IP：${displayIp}`,
    `结论：${payload.verdict}`,
    `规则版本：${payload.ruleVersion}`,
    '',
    '四关核验明细：',
  ];

  const orderedKeys = [
    ['networkAttribution', GATE_NAMES.network_attribution],
    ['prefixAttribution', GATE_NAMES.prefix_attribution],
    ['registryContent', GATE_NAMES.registry_content],
    ['reverseDns', GATE_NAMES.reverse_dns],
  ];

  for (const [key, label] of orderedKeys) {
    const g = payload.gates[key];
    const badge = g.status === 'pass' ? 'PASS' : g.status === 'fail' ? 'FAIL' : 'UNKNOWN';
    lines.push(`- ${label} [${badge}] (${g.reasonCode})`);
    for (const ev of g.evidence) {
      lines.push(`    · ${ev}`);
    }
    if (g.tags.length > 0) {
      lines.push(`    · 标签：${g.tags.join(', ')}`);
    }
  }

  if (rawContext.showFallbackUrls && rawContext.officialRegistryUrls) {
    lines.push('');
    lines.push('注册局官方查询链接：');
    for (const [reg, url] of Object.entries(rawContext.officialRegistryUrls)) {
      lines.push(`- ${reg}: ${maybeMask(url)}`);
    }
  }

  lines.push('');
  lines.push(`说明：${payload.disclaimer}`);
  lines.push(`数据来自 ipqc.cc · 完整报告：${payload.reportUrl}`);
  return lines.join('\n');
}

export async function runResidential(argv, deps = {}) {
  const stdout = deps.stdout || process.stdout;
  const stderr = deps.stderr || process.stderr;
  const env = deps.env || process.env;
  const opts = parseToolCliArgs(argv, env);

  if (opts.help) {
    stdout.write(`${HELP_TEXT}\n`);
    return 0;
  }
  if (opts.version) {
    stdout.write(`${TOOLKIT_VERSION}\n`);
    return 0;
  }
  if (opts.error) {
    stderr.write(`Error: ${opts.error}\n`);
    return 1;
  }

  const agent = detectAgent(env);
  const apiRes = await fetchIpqcToolEndpoint('residential', opts.ip, {
    apiBase: opts.apiBase,
    timeoutMs: opts.timeoutMs,
    fetchImpl: deps.fetchImpl,
    env,
  });

  const apiData = apiRes.ok ? apiRes.data : null;
  const targetIp = apiData?.ip || opts.ip || null;
  const officialRegistryUrls =
    apiData?.officialRegistryUrls || buildAllOfficialRegistryUrls(targetIp);
  const rawReportUrl = apiData?.reportUrl || buildFallbackReportUrl(targetIp, agent);

  let gate1;
  let gate4;

  if (apiRes.ok && apiData) {
    gate1 = normalizeServerGate(apiData.gates?.networkAttribution, evaluateGate1NetworkAttribution, {
      ipType: apiData.ipType,
      ipTypeReasonCode: apiData.ipTypeReasonCode,
      isPrivate: apiData.isPrivate,
      asn: apiData.asn,
      flags: apiData.flags,
    });
    gate4 = normalizeServerGate(apiData.gates?.reverseDns, evaluateGate4ReverseDns, {
      ptr: apiData.ptr,
      neighborPtr: apiData.neighborPtr,
    });
  } else {
    const reasonCode = apiRes.rateLimited ? 'api_rate_limited' : 'api_unavailable';
    const baseEvidence = [apiRes.error];
    if (!targetIp) {
      baseEvidence.push(...fallbackRegistryLinksList(null, officialRegistryUrls));
    }
    gate1 = makeDegradedGate(
      'network_attribution',
      1,
      reasonCode,
      apiRes.rateLimited
        ? `服务端触发限流（Retry-After: ${apiRes.retryAfterSeconds}s），暂无法确认网络归属`
        : '服务端暂不可用，无法获取 ASN 与网络归属信息',
      baseEvidence,
      [reasonCode],
    );
    gate4 = makeDegradedGate(
      'reverse_dns',
      4,
      reasonCode,
      apiRes.rateLimited
        ? `服务端触发限流（Retry-After: ${apiRes.retryAfterSeconds}s），暂无法获取 PTR 反向解析`
        : '服务端暂不可用，无法获取 PTR 反向解析与 FCrDNS 证据',
      [apiRes.error],
      [reasonCode],
    );
  }

  let gate2;
  let gate3;
  let rdapUnavailable = !apiRes.ok;

  const isPrivateTarget =
    Boolean(apiData?.isPrivate) || (targetIp ? isPrivateOrReservedIp(targetIp) : false);

  if (isPrivateTarget) {
    gate2 = makeDegradedGate(
      'prefix_attribution',
      2,
      'private_or_reserved_ip',
      '内网或 RFC 保留地址不发起注册局 RDAP 查询',
      ['RFC 保留/内网地址段'],
      ['private_or_reserved'],
    );
    gate3 = makeDegradedGate(
      'registry_content',
      3,
      'private_or_reserved_ip',
      '内网或 RFC 保留地址无公网注册局登记内容',
      ['RFC 保留/内网地址段'],
      ['private_or_reserved'],
    );
  } else if (targetIp) {
    const registry = await lookupLocalRdap(targetIp, {
      fetchImpl: deps.rdapFetchImpl || deps.fetchImpl,
      timeoutMs: opts.timeoutMs || deps.rdapTimeoutMs,
      userAgent: apiRes.userAgent,
      baseUrlOverrides: deps.rdapBaseUrlOverrides,
      cooldownMap: deps.cooldownMap,
      nowFn: deps.nowFn,
    });
    if (registry.status !== 'ok') {
      rdapUnavailable = true;
    }
    gate2 = evaluateGate2PrefixAttribution({
      asn: apiData?.asn || null,
      registry,
    });
    gate3 = evaluateGate3RegistryContent({ registry });
  } else {
    const reasonCode = apiRes.rateLimited ? 'api_rate_limited_no_ip' : 'api_unavailable_no_ip';
    const links = fallbackRegistryLinksList(null, officialRegistryUrls);
    gate2 = makeDegradedGate(
      'prefix_attribution',
      2,
      reasonCode,
      '未指定 IP 且服务端接口暂不可用，无法定位网段与注册局',
      [apiRes.error, ...links],
      [reasonCode],
    );
    gate3 = makeDegradedGate(
      'registry_content',
      3,
      reasonCode,
      '未指定 IP 且服务端接口暂不可用，无法查询登记内容',
      [apiRes.error, ...links],
      [reasonCode],
    );
  }

  const evaluation = mergeFourGates({
    networkAttribution: gate1,
    prefixAttribution: gate2,
    registryContent: gate3,
    reverseDns: gate4,
  });

  const jsonPayload = buildResidentialJsonPayload(evaluation, {
    reportUrl: rawReportUrl,
    ruleVersion: RULE_BUNDLE_VERSION,
    disclaimer: apiData?.disclaimer,
    mask: opts.mask,
    knownIp: targetIp,
  });

  if (opts.json) {
    stdout.write(`${JSON.stringify(jsonPayload, null, 2)}\n`);
  } else {
    stdout.write(
      `${formatResidentialText(jsonPayload, {
        targetIp,
        mask: opts.mask,
        showFallbackUrls: rdapUnavailable,
        officialRegistryUrls,
      })}\n`,
    );
  }

  if (opts.open) {
    await openBrowser(rawReportUrl, {
      displayUrl: jsonPayload.reportUrl,
      platform: deps.platform,
      spawnImpl: deps.spawnImpl,
      stderr,
    });
  }

  return 0;
}

const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const code = await runResidential(process.argv.slice(2));
  process.exit(code);
}
