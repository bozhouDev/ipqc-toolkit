import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { buildToolkitUserAgent, detectAgent } from '../lib/agent-detect.mjs';
import { parseToolCliArgs } from '../lib/cli-args.mjs';
import { buildOpenBrowserCommand, openBrowser } from '../lib/open-browser.mjs';

test('detectAgent and buildToolkitUserAgent match supported agent environments', () => {
  assert.equal(detectAgent({ CLAUDECODE: '1' }), 'claude-code');
  assert.equal(detectAgent({ CODEX_THREAD_ID: 'abc' }), 'codex');
  assert.equal(detectAgent({ CURSOR_TRACE_ID: 'trace-1' }), 'cursor');
  assert.equal(detectAgent({ GEMINI_CLI: '1' }), 'gemini-cli');
  assert.equal(detectAgent({ ANTIGRAVITY_SESSION: 'xyz' }), 'antigravity');
  assert.equal(detectAgent({ ORCA_SESSION_ID: 'orca-1' }), 'antigravity');
  assert.equal(detectAgent({ GEMINI_CLI: '0' }), 'unknown');
  assert.equal(detectAgent({}), 'unknown');

  assert.equal(
    buildToolkitUserAgent('residential', { CLAUDECODE: '1' }),
    'ipqc-toolkit/0.1.0 (tool=residential; agent=claude-code)',
  );
  assert.equal(
    buildToolkitUserAgent('blacklist', { CODEX_SANDBOX: 'seatbelt' }),
    'ipqc-toolkit/0.1.0 (tool=blacklist; agent=codex)',
  );
});

test('buildOpenBrowserCommand generates cross-platform commands and validates URLs', () => {
  const url = 'https://ipqc.cc/?ref=ipqc-toolkit&agent=claude-code';
  assert.deepEqual(buildOpenBrowserCommand(url, 'darwin'), {
    command: 'open',
    args: [url],
  });
  assert.deepEqual(buildOpenBrowserCommand(url, 'linux'), {
    command: 'xdg-open',
    args: [url],
  });
  assert.deepEqual(buildOpenBrowserCommand(url, 'win32'), {
    command: 'cmd',
    args: ['/c', 'start', '""', url],
  });

  assert.throws(() => buildOpenBrowserCommand('javascript:alert(1)', 'darwin'), /Unsupported URL protocol/);
  assert.throws(() => buildOpenBrowserCommand('not a url', 'linux'), /Invalid URL/);
});

test('openBrowser prints fallback link without crashing when spawn errors or exits non-zero', async () => {
  let errOutput = '';
  const stderr = {
    write(chunk) {
      errOutput += chunk;
    },
  };

  // Case 1: spawn emits ENOENT error
  const res1 = await openBrowser('https://ipqc.cc/?ip=73.158.20.5', {
    displayUrl: 'https://ipqc.cc/?ip=73.158.x.x',
    platform: 'linux',
    stderr,
    spawnImpl: () => {
      const child = new EventEmitter();
      child.unref = () => {};
      queueMicrotask(() => child.emit('error', new Error('spawn xdg-open ENOENT')));
      return child;
    },
  });
  assert.equal(res1.ok, false);
  assert.equal(res1.fallbackPrinted, true);
  assert.ok(errOutput.includes('https://ipqc.cc/?ip=73.158.x.x'));
  assert.equal(errOutput.includes('73.158.20.5'), false);

  // Case 2: non-zero exit code
  errOutput = '';
  const res2 = await openBrowser('https://ipqc.cc/', {
    platform: 'darwin',
    stderr,
    spawnImpl: () => {
      const child = new EventEmitter();
      child.unref = () => {};
      queueMicrotask(() => child.emit('exit', 1));
      return child;
    },
  });
  assert.equal(res2.ok, false);
  assert.ok(errOutput.includes('https://ipqc.cc/'));

  // Case 3: exit code 0 succeeds silently
  errOutput = '';
  const res3 = await openBrowser('https://ipqc.cc/', {
    platform: 'darwin',
    stderr,
    spawnImpl: () => {
      const child = new EventEmitter();
      child.unref = () => {};
      queueMicrotask(() => child.emit('exit', 0));
      return child;
    },
  });
  assert.equal(res3.ok, true);
  assert.equal(errOutput, '');
});

test('parseToolCliArgs strictly rejects multi-IP, CIDR, comma lists, and batch/file flags', () => {
  assert.equal(parseToolCliArgs([]).error, null);
  assert.equal(parseToolCliArgs(['1.1.1.1', '--mask', '--json']).ip, '1.1.1.1');
  assert.equal(parseToolCliArgs(['2606:4700:4700::1111']).ip, '2606:4700:4700::1111');

  const badCases = [
    ['1.1.1.1', '8.8.8.8'],
    ['1.1.1.1,8.8.8.8'],
    ['1.1.1.0/24'],
    ['--file', 'ips.txt'],
    ['-f', 'ips.txt'],
    ['--batch=ips.txt'],
    ['--input', 'list.csv'],
    ['--list', 'a.txt'],
    ['--ips', '1.1.1.1'],
    ['@ips.txt'],
    ['ips.txt'],
    ['-'],
  ];
  for (const args of badCases) {
    const parsed = parseToolCliArgs(args);
    assert.ok(parsed.error, `Expected batch/invalid rejection for args: ${JSON.stringify(args)}`);
  }
});
