#!/usr/bin/env node
/**
 * ipqc-toolkit tool 3: `blacklist` (九家黑名单与离线名单查询)
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectAgent, TOOLKIT_VERSION } from './_lib/agent-detect.mjs';
import { fetchIpqcToolEndpoint } from './_lib/api-client.mjs';
import { parseToolCliArgs } from './_lib/cli-args.mjs';
import { buildBlacklistJsonPayload } from './_lib/mask-serialize.mjs';
import { openBrowser } from './_lib/open-browser.mjs';

const HELP_TEXT = `ipqc-toolkit blacklist v${TOOLKIT_VERSION} — 九家 DNSBL 与离线黑名单查询
Usage:
  node scripts/blacklist.mjs [ip] [options]

Options:
  --json               输出严格白名单结构化 JSON
  --mask               脱敏所有输出文本与 URL 中的 IPv4 / IPv6 字面量
  --open               尝试在系统默认浏览器打开完整报告（失败时打印链接）
  --api-base <url>     覆盖 ipqc API 地址（默认读取 IPQC_API_BASE 或 https://ipqc.cc）
  --timeout <ms>       覆盖请求超时时间（毫秒）
  -h, --help           显示帮助
  -v, --version        显示版本
`;

const CATEGORY_LABELS = {
  mail_policy: '邮件策略 (mail_policy)',
  attack: '攻击扫描 (attack)',
  proxy_abuse: '代理滥用 (proxy_abuse)',
  tor_exit: 'Tor 出口 (tor_exit)',
};

const STATUS_LABELS = {
  listed: '列入',
  clean: '未列入',
  refused: '拒绝查询',
  error: '查询失败',
  unsupported: '不适用',
};

function buildFallbackReportUrl(ip, agent) {
  const url = new URL('https://ipqc.cc/');
  if (ip) url.searchParams.set('ip', ip);
  url.searchParams.set('ref', 'ipqc-toolkit');
  url.searchParams.set('agent', agent || 'unknown');
  return url.toString();
}

export function formatBlacklistText(payload) {
  if (payload.status === 'unavailable') {
    const lines = [
      `[IPQC 九家黑名单查询] 目标 IP：${payload.ip || '未获取（接口暂不可用）'}`,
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

  const off = payload.offlineLists || {};
  const offlineHits = [
    off.ipsumHits > 0 ? `IPsum(${off.ipsumHits})` : null,
    off.inBitwire ? 'Bitwire' : null,
    off.inBitwireInbound ? 'Bitwire-Inbound' : null,
    off.inSpamhausDrop ? 'Spamhaus-DROP' : null,
    off.inAsnDrop ? 'Spamhaus-ASN-DROP' : null,
    off.isTorExit ? 'Tor-Exit' : null,
    off.isBotProxy ? 'BotProxy' : null,
  ].filter(Boolean);

  const stats = payload.stats || {};
  const lines = [
    `[IPQC 九家黑名单查询] 目标 IP：${payload.ip}`,
    `总览：${payload.blacklistSummary || `命中 ${payload.blacklistHitCount} 项`}`,
    `离线黑名单：${offlineHits.length > 0 ? offlineHits.join(', ') : '未命中'}`,
    `实时 DNSBL：适用 ${stats.applicable ?? 0} 家 · 成功 ${stats.succeeded ?? 0} 家 · 列入 ${stats.listed ?? 0} 家 · 失败 ${stats.failed ?? 0} 家`,
  ];

  for (const [cat, label] of Object.entries(CATEGORY_LABELS)) {
    const zones = payload.grouped?.[cat] || [];
    lines.push('');
    lines.push(`${label}：`);
    if (zones.length === 0) {
      lines.push('- （该分类无条目）');
      continue;
    }
    for (const z of zones) {
      const st = STATUS_LABELS[z.status] || z.status;
      const codeStr = z.code ? ` [${z.code}]` : z.codes?.length ? ` [${z.codes.join(',')}]` : '';
      const meaningStr = z.meaning ? ` — ${z.meaning}` : '';
      lines.push(`- ${z.name}: ${st}${codeStr}${meaningStr}`);
    }
  }

  lines.push('');
  lines.push(`说明：${payload.disclaimer}`);
  lines.push(`数据来自 ipqc.cc · 完整报告：${payload.reportUrl}`);
  return lines.join('\n');
}

export async function runBlacklist(argv, deps = {}) {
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
  const apiRes = await fetchIpqcToolEndpoint('blacklist', opts.ip, {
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

  const jsonPayload = buildBlacklistJsonPayload(sourceObj, {
    mask: opts.mask,
    knownIp: targetIp,
  });

  if (opts.json) {
    stdout.write(`${JSON.stringify(jsonPayload, null, 2)}\n`);
  } else {
    stdout.write(`${formatBlacklistText(jsonPayload)}\n`);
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
  const code = await runBlacklist(process.argv.slice(2));
  process.exit(code);
}
