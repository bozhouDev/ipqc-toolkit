/**
 * Detect invoking AI coding agent from environment variables and build standard User-Agent header.
 */

export const TOOLKIT_VERSION = '0.1.0';

function isNonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isEnabledFlag(value) {
  if (!isNonEmpty(value)) return false;
  const lower = value.trim().toLowerCase();
  return lower !== '0' && lower !== 'false' && lower !== 'no';
}

function sanitizeToken(value, fallback = 'unknown') {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

/**
 * Identify calling agent by inspecting environment variables:
 * - CLAUDECODE=1 -> claude-code
 * - CODEX_* -> codex
 * - CURSOR_TRACE_ID -> cursor
 * - GEMINI_CLI -> gemini-cli
 * - ANTIGRAVITY_* / ORCA_* -> antigravity
 * - otherwise -> unknown
 */
export function detectAgent(env = process.env) {
  if (!env || typeof env !== 'object') return 'unknown';

  if (env.CLAUDECODE === '1' || env.CLAUDECODE === 'true') {
    return 'claude-code';
  }

  const keys = Object.keys(env);
  if (keys.some((k) => k.startsWith('CODEX_') && isNonEmpty(env[k]))) {
    return 'codex';
  }

  if (isNonEmpty(env.CURSOR_TRACE_ID)) {
    return 'cursor';
  }

  if (isEnabledFlag(env.GEMINI_CLI)) {
    return 'gemini-cli';
  }

  if (
    keys.some(
      (k) => (k.startsWith('ANTIGRAVITY_') || k.startsWith('ORCA_')) && isNonEmpty(env[k]),
    )
  ) {
    return 'antigravity';
  }

  return 'unknown';
}

export function buildToolkitUserAgent(tool, env = process.env, version = TOOLKIT_VERSION) {
  const safeTool = sanitizeToken(tool, 'unknown');
  const agent = detectAgent(env);
  const safeVersion =
    typeof version === 'string' && /^[0-9]+\.[0-9]+\.[0-9]+(?:-[a-z0-9.]+)?$/i.test(version.trim())
      ? version.trim()
      : TOOLKIT_VERSION;
  return `ipqc-toolkit/${safeVersion} (tool=${safeTool}; agent=${agent})`;
}
