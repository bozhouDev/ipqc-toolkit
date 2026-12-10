/**
 * Strict single-optional-IP CLI argument parser.
 * Explicitly rejects multi-IP lists, CIDR ranges, file inputs, and batch flags.
 */

import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function resolveRealPath(targetPath) {
  const resolved = path.resolve(targetPath);
  try {
    return fs.realpathSync(resolved);
  } catch {
    return resolved;
  }
}

/**
 * Check whether the current ESM module was executed directly (handles symlinks such as
 * macOS `/tmp -> /private/tmp` and symlinked Skills directories).
 */
export function isMainModule(metaUrl, argv1 = process.argv[1]) {
  if (!argv1) return false;
  return resolveRealPath(argv1) === resolveRealPath(fileURLToPath(metaUrl));
}

const BATCH_FLAGS = new Set([
  '-f',
  '--file',
  '--input',
  '--batch',
  '--list',
  '--ips',
  '--stdin',
  '-',
]);

export function parseToolCliArgs(argv, env = process.env) {
  const opts = {
    ip: null,
    json: false,
    mask: false,
    open: false,
    apiBase: env.IPQC_API_BASE || 'https://ipqc.cc',
    timeoutMs: null,
    help: false,
    version: false,
    error: null,
  };

  const positionals = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '-v' || arg === '--version') {
      opts.version = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--mask') {
      opts.mask = true;
    } else if (arg === '--open') {
      opts.open = true;
    } else if (arg === '--api-base' || arg.startsWith('--api-base=')) {
      const val = arg.includes('=') ? arg.split('=', 2)[1] : argv[++i];
      if (!val || !/^https?:\/\//i.test(val.trim())) {
        opts.error = `Invalid --api-base URL: ${val ?? '(missing)'}`;
        return opts;
      }
      opts.apiBase = val.trim().replace(/\/+$/, '');
    } else if (arg === '--timeout' || arg.startsWith('--timeout=')) {
      const raw = arg.includes('=') ? arg.split('=', 2)[1] : argv[++i];
      const num = Number(raw);
      if (!raw || !Number.isFinite(num) || num <= 0) {
        opts.error = `Invalid --timeout value: ${raw ?? '(missing)'}`;
        return opts;
      }
      opts.timeoutMs = Math.round(num);
    } else if (
      BATCH_FLAGS.has(arg) ||
      arg.startsWith('--file=') ||
      arg.startsWith('--input=') ||
      arg.startsWith('--batch=') ||
      arg.startsWith('--list=') ||
      arg.startsWith('--ips=')
    ) {
      opts.error = `不支持批量或文件参数 (${arg})：每次仅允许查询单个可选 IP`;
      return opts;
    } else if (arg.startsWith('-')) {
      opts.error = `未知参数: ${arg}`;
      return opts;
    } else {
      positionals.push(arg);
    }
  }

  if (opts.help || opts.version) {
    return opts;
  }

  if (positionals.length > 1) {
    opts.error = `不支持多 IP 批量查询（收到 ${positionals.length} 个位置参数）：每次仅允许查询单个可选 IP`;
    return opts;
  }

  if (positionals.length === 1) {
    const rawIp = positionals[0].trim();
    if (
      !rawIp ||
      rawIp.startsWith('@') ||
      rawIp.includes(',') ||
      rawIp.includes(';') ||
      rawIp.includes('/') ||
      /\s/.test(rawIp)
    ) {
      opts.error = `不支持批量列表、CIDR 或文件输入 (${rawIp})：每次仅允许传入单个 IPv4 或 IPv6 地址`;
      return opts;
    }
    if (net.isIP(rawIp) === 0) {
      opts.error = `无效的 IP 地址或不受支持的参数 (${rawIp})：请传入单个 IPv4/IPv6 地址或不传参数查询当前出口`;
      return opts;
    }
    opts.ip = rawIp;
  }

  return opts;
}
