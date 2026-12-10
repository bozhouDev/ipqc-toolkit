#!/usr/bin/env node
/**
 * ipqc-toolkit tool 2: `purity` (IP 纯净度查询)
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectAgent, TOOLKIT_VERSION } from './_lib/agent-detect.mjs';
import { fetchIpqcToolEndpoint } from './_lib/api-client.mjs';
import { parseToolCliArgs } from './_lib/cli-args.mjs';
import { buildPurityJsonPayload } from './_lib/mask-serialize.mjs';
import { openBrowser } from './_lib/open-browser.mjs';

const HELP_TEXT = `ipqc-toolkit purity v${TOOLKIT_VERSION} — IP 纯净度与扣分明细查询
Usage:
  node scripts/purity.mjs [ip] [options]

Options:
  --json               输出严格白名单结构化 JSON
  --mask               脱敏所有输出文本与 URL 中的 IPv4 / IPv6 字面量
  --open               尝试在系统默认浏览器打开完整报告（失败时打印链接）
  --api-base <url>     覆盖 ipqc API 地址（默认读取 IPQC_API_BASE 或 https://ipqc.cc）
  --timeout <ms>       覆盖请求超时时间（毫秒）
  -h, --help           显示帮助
  -v, --version        显示版本
`;

function buildFallbackReportUrl(ip, agent) {
  const url = new URL('https://ipqc.cc/');
  if (ip) url.searchParams.set('ip', ip);
  url.searchParams.set('ref', 'ipqc-toolkit');
  url.searchParams.set('agent', agent || 'unknown');
  return url.toString();
}

export function formatPurityText(payload) {
  if (payload.status === 'unavailable') {
    const lines = [
      `[IPQC IP 纯净度查询] 目标 IP：${payload.ip || '未获取（接口暂不可用）'}`,
      `状态：暂不可用（${payload.error}）`,
    ];
    if (typeof payload.retryAfterSeconds === 'number') {
      lines.push(`限流等待建议：请等待 ${payload.retryAfterSeconds}s 后再试`);
    }
    lines.push('');
    lines.push(`说明：${payload.disclaimer}`);
    lines.push(`数据来自 ipqc.cc · 完整报告：${payload.reportUrl}`);
    return lines.join('\n');
  }

  const scoreVal = payload.score?.value !== null && payload.score?.value !== undefined
    ? `${payload.score.value}/100`
    : 'N/A';
  const riskVal = payload.score?.riskScore !== null && payload.score?.riskScore !== undefined
    ? `风控值 ${payload.score.riskScore}`
    : '风控值暂不评估';
  const asnStr = payload.asn?.asn
    ? `AS${payload.asn.asn}${payload.asn.org ? ` (${payload.asn.org})` : ''}`
    : payload.asn?.org || '未知 ASN';
  const geoPrimary = payload.geo?.primary;
  const geoStr = geoPrimary
    ? [geoPrimary.countryCode, geoPrimary.countryName, geoPrimary.region, geoPrimary.city]
        .filter(Boolean)
        .join(' · ')
    : '未知';

  const lines = [
    `[IPQC IP 纯净度查询] 目标 IP：${payload.ip}`,
    `纯净度评分：${scoreVal}（${payload.score.label} · ${payload.score.riskLabel} · ${riskVal}）`,
    `网络类型：${payload.ipTypeLabel}${payload.ipTypeEvidence ? `（${payload.ipTypeEvidence}）` : ''}`,
    `所属网络：${asnStr}`,
    `地理归属：${geoStr}`,
  ];

  if (payload.nativeCheck?.label) {
    lines.push(`原生检测：${payload.nativeCheck.label}${payload.nativeCheck.note ? `（${payload.nativeCheck.note}）` : ''}`);
  }
  if (payload.neighbor?.summary) {
    lines.push(`同段邻居：${payload.neighbor.summary}`);
  }
  if (payload.score?.appliedCap) {
    lines.push(`评分上限：<= ${payload.score.appliedCap.cap}（${payload.score.appliedCap.reason}）`);
  }

  const breakdown = payload.score?.breakdown || [];
  lines.push('');
  lines.push(`扣分与评估明细（共 ${breakdown.length} 项）：`);
  if (breakdown.length === 0) {
    lines.push('- 无扣分记录');
  } else {
    for (const item of breakdown) {
      const deltaStr = item.delta === 0 ? '0' : `${item.delta}`;
      lines.push(`- [${deltaStr}] ${item.label}：${item.reason}（来源：${item.source}）`);
    }
  }

  lines.push('');
  lines.push(`说明：${payload.disclaimer}`);
  lines.push(`数据来自 ipqc.cc · 完整报告：${payload.reportUrl}`);
  return lines.join('\n');
}

export async function runPurity(argv, deps = {}) {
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
  const apiRes = await fetchIpqcToolEndpoint('purity', opts.ip, {
    apiBase: opts.apiBase,
    timeoutMs: opts.timeoutMs,
    fetchImpl: deps.fetchImpl,
    env,
  });

  const targetIp = (apiRes.ok ? apiRes.data?.ip : null) || opts.ip || null;
  const rawReportUrl =
    (apiRes.ok ? apiRes.data?.reportUrl : null) || buildFallbackReportUrl(targetIp, agent);

  const sourceObj = apiRes.ok
    ? apiRes.data
    : {
        degraded: true,
        ip: targetIp,
        error: apiRes.error,
        retryAfterSeconds: apiRes.retryAfterSeconds,
        reportUrl: rawReportUrl,
      };

  const jsonPayload = buildPurityJsonPayload(sourceObj, {
    mask: opts.mask,
    knownIp: targetIp,
  });

  if (opts.json) {
    stdout.write(`${JSON.stringify(jsonPayload, null, 2)}\n`);
  } else {
    stdout.write(`${formatPurityText(jsonPayload)}\n`);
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
  const code = await runPurity(process.argv.slice(2));
  process.exit(code);
}
