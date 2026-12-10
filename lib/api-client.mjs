/**
 * Shared HTTP client for `${IPQC_API_BASE}/api/tools/v1/{residential,purity,blacklist}`.
 * Handles Agent User-Agent headers, request timeout, and HTTP 429 Retry-After parsing.
 */

import { buildToolkitUserAgent } from './agent-detect.mjs';
import { parseRetryAfterSeconds } from './rdap-local.mjs';

export const DEFAULT_API_TIMEOUT_MS = 8000;

function getHeader(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === 'function') return headers.get(name);
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) {
      return Array.isArray(v) ? v[0] : String(v);
    }
  }
  return null;
}

export async function fetchIpqcToolEndpoint(tool, ip, options = {}) {
  const apiBase = (options.apiBase || process.env.IPQC_API_BASE || 'https://ipqc.cc').replace(
    /\/+$/,
    '',
  );
  const timeoutMs =
    typeof options.timeoutMs === 'number' && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_API_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const env = options.env || process.env;
  const userAgent = buildToolkitUserAgent(tool, env);

  const url = new URL(`${apiBase}/api/tools/v1/${tool}`);
  if (ip) {
    url.searchParams.set('ip', ip);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': userAgent,
      },
      signal: controller.signal,
    });

    if (response.status === 429) {
      const retryAfterSeconds =
        parseRetryAfterSeconds(getHeader(response.headers, 'retry-after')) ?? 60;
      return {
        ok: false,
        rateLimited: true,
        status: 429,
        retryAfterSeconds,
        error: `ipqc.cc 工具接口触发限流（HTTP 429，Retry-After: ${retryAfterSeconds}s）`,
        userAgent,
      };
    }

    if (response.status < 200 || response.status >= 300) {
      return {
        ok: false,
        rateLimited: false,
        status: response.status,
        error: `ipqc.cc 工具接口返回 HTTP ${response.status}`,
        userAgent,
      };
    }

    const text = await response.text();
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object') {
      return {
        ok: false,
        rateLimited: false,
        status: response.status,
        error: 'ipqc.cc 工具接口返回非对象 JSON',
        userAgent,
      };
    }

    return {
      ok: true,
      status: response.status,
      data,
      userAgent,
    };
  } catch (err) {
    const isTimeout = err?.name === 'AbortError' || /abort|timeout/i.test(String(err?.message || ''));
    return {
      ok: false,
      rateLimited: false,
      status: 0,
      error: isTimeout
        ? `ipqc.cc 工具接口请求超时（>${timeoutMs}ms）`
        : `ipqc.cc 工具接口请求失败：${err instanceof Error ? err.message : String(err)}`,
      userAgent,
    };
  } finally {
    clearTimeout(timer);
  }
}
