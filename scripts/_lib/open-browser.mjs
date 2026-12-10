/**
 * Cross-platform browser opener with safe URL printing fallback on failure.
 * Supports macOS (`open`), Linux (`xdg-open`), and Windows (`cmd /c start ""`).
 */

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function buildOpenBrowserCommand(url, platform = process.platform) {
  if (!url || typeof url !== 'string') {
    throw new Error('Missing URL to open');
  }
  let parsed;
  try {
    parsed = new URL(url.trim());
  } catch {
    throw new Error(`Invalid URL: ${url}`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported URL protocol: ${parsed.protocol}`);
  }
  const safeUrl = parsed.toString();

  if (platform === 'darwin') {
    return { command: 'open', args: [safeUrl] };
  }
  if (platform === 'win32') {
    return { command: 'cmd', args: ['/c', 'start', '""', safeUrl] };
  }
  return { command: 'xdg-open', args: [safeUrl] };
}

export async function openBrowser(url, options = {}) {
  const platform = options.platform || process.platform;
  const spawnImpl = options.spawnImpl || spawn;
  const stderr = options.stderr || process.stderr;
  const displayUrl = options.displayUrl || url;
  const waitMs = typeof options.waitMs === 'number' ? options.waitMs : 1200;

  let cmdSpec;
  try {
    cmdSpec = buildOpenBrowserCommand(url, platform);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    stderr.write(`无法打开浏览器（${reason}），请手动访问：${displayUrl}\n`);
    return { ok: false, reason, fallbackPrinted: true };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (!result.ok) {
        stderr.write(
          `无法自动打开浏览器（${result.reason}），请手动访问：${displayUrl}\n`,
        );
      }
      resolve(result);
    };

    let child;
    try {
      child = spawnImpl(cmdSpec.command, cmdSpec.args, {
        stdio: 'ignore',
        detached: true,
        windowsHide: true,
      });
    } catch (err) {
      finish({
        ok: false,
        command: cmdSpec.command,
        args: cmdSpec.args,
        reason: err instanceof Error ? err.message : String(err),
        fallbackPrinted: true,
      });
      return;
    }

    const timer = setTimeout(() => {
      if (typeof child?.unref === 'function') {
        child.unref();
      }
      finish({
        ok: true,
        command: cmdSpec.command,
        args: cmdSpec.args,
      });
    }, waitMs);

    child.once('error', (err) => {
      finish({
        ok: false,
        command: cmdSpec.command,
        args: cmdSpec.args,
        reason: err instanceof Error ? err.message : String(err),
        fallbackPrinted: true,
      });
    });

    child.once('exit', (code) => {
      if (code === 0) {
        finish({
          ok: true,
          command: cmdSpec.command,
          args: cmdSpec.args,
        });
      } else {
        finish({
          ok: false,
          command: cmdSpec.command,
          args: cmdSpec.args,
          reason: `exit code ${code}`,
          fallbackPrinted: true,
        });
      }
    });
  });
}

const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const targetUrl = process.argv[2];
  if (!targetUrl) {
    process.stderr.write('Usage: node scripts/_lib/open-browser.mjs <https-url>\n');
    process.exit(1);
  }
  const result = await openBrowser(targetUrl);
  process.exit(result.ok ? 0 : 0);
}
