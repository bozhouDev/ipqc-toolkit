import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { runBlacklist } from '../scripts/blacklist.mjs';
import { runPurity } from '../scripts/purity.mjs';
import { runResidential } from '../scripts/residential.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOOLKIT_ROOT = path.resolve(__dirname, '..');

function makeBufferStream() {
  let buf = '';
  return {
    stream: {
      write(chunk) {
        buf += String(chunk);
      },
    },
    read() {
      return buf;
    },
  };
}

function makeMockHttpResponse(status, body, headers = {}, url = '') {
  return {
    status,
    url,
    headers: new Headers(headers),
    async text() {
      return typeof body === 'string' ? body : JSON.stringify(body);
    },
  };
}

test('runResidential end-to-end produces 真住宅 / 不是住宅 / 无法确认, strict --mask --json, and single-line attribution', async () => {
  const comcastApi = {
    ok: true,
    ip: '73.158.20.5',
    version: 4,
    isPrivate: false,
    ruleBundleVersion: '2026.12.10-v1',
    modelVersion: 'v1.5',
    ipType: 'residential',
    ipTypeLabel: '住宅家宽',
    ipTypeReasonCode: 'known_residential_whitelist',
    asn: { asn: 7922, org: 'Comcast Cable Communications, LLC', country: 'US' },
    ptr: {
      status: 'found',
      hostname: 'c-73-158-20-5.hsd1.ca.comcast.net',
      forwardConfirmed: true,
      ownershipVerified: true,
    },
    flags: { isTor: false, isVpn: false, isProxy: false, isDatacenter: false, isMobile: false, isRelay: false, isBogon: false },
    officialRegistryUrls: {
      arin: 'https://search.arin.net/rdap/?query=73.158.20.5',
      ripe: 'https://apps.db.ripe.net/db-web-ui/query?searchtext=73.158.20.5',
      apnic: 'https://wq.apnic.net/static/search.html?query=73.158.20.5',
      lacnic: 'https://rdap.lacnic.net/rdap/ip/73.158.20.5',
      afrinic: 'https://afrinic.net/whois?searchtext=73.158.20.5',
      registro_br: 'https://rdap.registro.br/ip/73.158.20.5',
    },
    reportUrl: 'https://ipqc.cc/?ip=73.158.20.5&ref=ipqc-toolkit&agent=claude-code',
  };

  const comcastRdap = {
    handle: 'NET-73-158-0-0-1',
    name: 'BAYAREA-CPE-48',
    type: 'ASSIGNMENT',
    status: ['active'],
    startAddress: '73.158.0.0',
    endAddress: '73.158.255.255',
    entities: [
      {
        handle: 'C05724108',
        roles: ['registrant'],
        vcardArray: ['vcard', [['kind', {}, 'text', 'org'], ['fn', {}, 'text', 'Comcast IP Services, L.L.C.']]],
      },
    ],
  };

  let capturedUa = null;
  const stdoutCap = makeBufferStream();
  const stderrCap = makeBufferStream();

  const exitCode = await runResidential(['73.158.20.5', '--mask', '--json'], {
    env: { CLAUDECODE: '1' },
    stdout: stdoutCap.stream,
    stderr: stderrCap.stream,
    cooldownMap: new Map(),
    fetchImpl: async (url, init) => {
      if (url.includes('/api/tools/v1/residential')) {
        capturedUa = init.headers['User-Agent'];
        return makeMockHttpResponse(200, comcastApi);
      }
      return makeMockHttpResponse(200, comcastRdap);
    },
  });

  assert.equal(exitCode, 0);
  assert.equal(capturedUa, 'ipqc-toolkit/0.1.0 (tool=residential; agent=claude-code)');
  const parsed = JSON.parse(stdoutCap.read());
  assert.equal(parsed.verdict, '真住宅');
  assert.equal(parsed.ruleVersion, '2026.12.10-v1');
  assert.equal(stdoutCap.read().includes('73.158.20.5'), false);
  assert.ok(parsed.reportUrl.includes('?ip=73.158.x.x'));

  // Text mode ends with single attribution line
  const textOut = makeBufferStream();
  await runResidential(['73.158.20.5', '--mask'], {
    env: { CLAUDECODE: '1' },
    stdout: textOut.stream,
    stderr: stderrCap.stream,
    cooldownMap: new Map(),
    fetchImpl: async (url) =>
      url.includes('/api/tools/v1/residential')
        ? makeMockHttpResponse(200, comcastApi)
        : makeMockHttpResponse(200, comcastRdap),
  });
  const lines = textOut.read().trim().split('\n');
  assert.equal(lines.at(-1), '数据来自 ipqc.cc · 完整报告：https://ipqc.cc/?ip=73.158.x.x&ref=ipqc-toolkit&agent=claude-code');
  assert.equal(textOut.read().includes('73.158.20.5'), false);
});

test('runResidential degrades honestly to 无法确认 with official registry links on server 429 or RDAP timeout', async () => {
  // Case 1: Server returns HTTP 429 with Retry-After: 45, no target IP provided
  const out1 = makeBufferStream();
  const code1 = await runResidential(['--json'], {
    env: { CURSOR_TRACE_ID: 'cur-1' },
    stdout: out1.stream,
    stderr: makeBufferStream().stream,
    cooldownMap: new Map(),
    fetchImpl: async () => makeMockHttpResponse(429, { error: 'rate limited' }, { 'Retry-After': '45' }),
  });
  assert.equal(code1, 0);
  const res1 = JSON.parse(out1.read());
  assert.equal(res1.verdict, '无法确认');
  assert.equal(res1.gates.networkAttribution.status, 'unknown');
  assert.equal(res1.gates.networkAttribution.reasonCode, 'api_rate_limited');
  assert.ok(res1.gates.networkAttribution.evidence.some((e) => e.includes('45s')));
  assert.ok(res1.gates.prefixAttribution.evidence.some((e) => e.includes('search.arin.net')));

  // Case 2: Server returns 200 (residential Comcast), RDAP returns 429 -> Gate 2 & 3 unknown with official link -> 无法确认
  const out2 = makeBufferStream();
  await runResidential(['73.158.20.5', '--json'], {
    env: {},
    stdout: out2.stream,
    stderr: makeBufferStream().stream,
    cooldownMap: new Map(),
    fetchImpl: async (url) => {
      if (url.includes('/api/tools/v1/residential')) {
        return makeMockHttpResponse(200, {
          ok: true,
          ip: '73.158.20.5',
          version: 4,
          isPrivate: false,
          ipType: 'residential',
          asn: { asn: 7922, org: 'Comcast Cable' },
          ptr: { status: 'found', hostname: 'c-73-158-20-5.hsd1.ca.comcast.net', forwardConfirmed: true, ownershipVerified: true },
          flags: {},
          reportUrl: 'https://ipqc.cc/?ip=73.158.20.5&ref=ipqc-toolkit&agent=unknown',
        });
      }
      return makeMockHttpResponse(429, {}, { 'Retry-After': '12' });
    },
  });
  const res2 = JSON.parse(out2.read());
  assert.equal(res2.verdict, '无法确认');
  assert.equal(res2.gates.prefixAttribution.status, 'unknown');
  assert.equal(res2.gates.registryContent.status, 'unknown');
  assert.ok(res2.gates.prefixAttribution.evidence.some((e) => e.includes('https://search.arin.net/rdap/?query=73.158.20.5')));
});

test('runPurity and runBlacklist format expected outputs and handle 429 degradation', async () => {
  const purityOut = makeBufferStream();
  await runPurity(['73.158.20.5', '--mask'], {
    env: { GEMINI_CLI: '1' },
    stdout: purityOut.stream,
    stderr: makeBufferStream().stream,
    fetchImpl: async () =>
      makeMockHttpResponse(200, {
        ok: true,
        ip: '73.158.20.5',
        version: 4,
        isPrivate: false,
        modelVersion: 'v1.5',
        score: {
          value: 92,
          grade: 'extremely_clean',
          label: '极度纯净',
          riskScore: 8,
          riskLabel: '极低风险',
          verdict: '干净',
          insufficientEvidence: false,
          appliedCap: null,
          breakdown: [{ id: 'res', label: '家宽网络', reason: '住宅宽带', delta: 0, source: 'ipqc', severity: 'info', category: 'type' }],
        },
        ipType: 'residential',
        ipTypeLabel: '住宅家宽',
        asn: { asn: 7922, org: 'Comcast Cable', country: 'US' },
        geo: { primary: { countryCode: 'US', countryName: '美国', city: 'San Jose' } },
        nativeCheck: { status: 'native', label: '疑似原生', registeredCountry: 'US', locatedCountry: 'US', note: '一致不等于一定原生' },
        neighbor: { cidr24: '73.158.20.0/24', flaggedCount: 0, highConfidenceCount: 0, ratio: 0, level: 'clean', summary: '无污染邻居' },
        reportUrl: 'https://ipqc.cc/?ip=73.158.20.5&ref=ipqc-toolkit&agent=gemini-cli',
      }),
  });
  const purityText = purityOut.read().trim();
  assert.match(purityText, /92\/100/);
  assert.equal(purityText.includes('73.158.20.5'), false);
  assert.ok(purityText.endsWith('数据来自 ipqc.cc · 完整报告：https://ipqc.cc/?ip=73.158.x.x&ref=ipqc-toolkit&agent=gemini-cli'));

  const blOut = makeBufferStream();
  await runBlacklist(['45.76.1.1', '--mask'], {
    env: { ANTIGRAVITY_ENV: '1' },
    stdout: blOut.stream,
    stderr: makeBufferStream().stream,
    fetchImpl: async () =>
      makeMockHttpResponse(200, {
        ok: true,
        ip: '45.76.1.1',
        version: 4,
        isPrivate: false,
        modelVersion: 'v1.5',
        dnsblParserVersion: 2,
        stats: { applicable: 9, succeeded: 9, listed: 1, failed: 0 },
        zones: [
          { zoneId: 'spamcop', name: 'SpamCop', category: 'mail_policy', status: 'clean' },
          { zoneId: 'blocklist_de', name: 'Blocklist.de', category: 'attack', status: 'clean' },
          { zoneId: 'dronebl', name: 'DroneBL', category: 'proxy_abuse', status: 'listed', code: '127.0.0.8', meaning: '开放 SOCKS 代理节点' },
          { zoneId: 'dan_torexit', name: 'dan.me.uk Tor Exit', category: 'tor_exit', status: 'clean' },
        ],
        offlineLists: { ipsumHits: 1, inBitwire: false, inBitwireInbound: false, inSpamhausDrop: false, inAsnDrop: false, isTorExit: false, isBotProxy: false },
        blacklistHitCount: 2,
        blacklistSummary: '命中 IPsum(1) 与 DroneBL',
        reportUrl: 'https://ipqc.cc/?ip=45.76.1.1&ref=ipqc-toolkit&agent=antigravity',
      }),
  });
  const blText = blOut.read().trim();
  assert.match(blText, /邮件策略 \(mail_policy\)/);
  assert.match(blText, /攻击扫描 \(attack\)/);
  assert.match(blText, /代理滥用 \(proxy_abuse\)/);
  assert.match(blText, /Tor 出口 \(tor_exit\)/);
  assert.match(blText, /DroneBL: 列入 \[127\.0\.0\.8\]/);
  assert.equal(blText.includes('45.76.1.1'), false);
  assert.ok(blText.endsWith('数据来自 ipqc.cc · 完整报告：https://ipqc.cc/?ip=45.76.x.x&ref=ipqc-toolkit&agent=antigravity'));
});

test('Node (.mjs) and bash curl (.sh) CLI scripts work against live HTTP mock server and reject batch flags', async () => {
  const seenRequests = [];
  const server = http.createServer((req, res) => {
    seenRequests.push({ url: req.url, ua: req.headers['user-agent'] });

    if (req.url.startsWith('/rdap/ip/73.158.20.5')) {
      res.writeHead(200, { 'Content-Type': 'application/rdap+json' });
      res.end(
        JSON.stringify({
          handle: 'NET-73-158-0-0-1',
          name: 'BAYAREA-CPE-48',
          type: 'ASSIGNMENT',
          status: ['active'],
          entities: [
            {
              handle: 'C05724108',
              roles: ['registrant'],
              vcardArray: ['vcard', [['kind', {}, 'text', 'org'], ['fn', {}, 'text', 'Comcast IP Services, L.L.C.']]],
            },
          ],
        }),
      );
      return;
    }

    if (req.url.startsWith('/api/tools/v1/residential')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          ip: '73.158.20.5',
          version: 4,
          isPrivate: false,
          ipType: 'residential',
          ipTypeReasonCode: 'known_residential_whitelist',
          asn: { asn: 7922, org: 'Comcast Cable Communications, LLC' },
          ptr: {
            status: 'found',
            hostname: 'c-73-158-20-5.hsd1.ca.comcast.net',
            forwardConfirmed: true,
            ownershipVerified: true,
          },
          flags: {},
          reportUrl: 'https://ipqc.cc/?ip=73.158.20.5&ref=ipqc-toolkit&agent=codex',
        }),
      );
      return;
    }

    if (req.url.startsWith('/api/tools/v1/purity')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          ip: '73.158.20.5',
          version: 4,
          isPrivate: false,
          modelVersion: 'v1.5',
          score: { value: 96, grade: 'extremely_clean', label: '极度纯净', riskScore: 4, riskLabel: '极低风险', verdict: '干净', insufficientEvidence: false, breakdown: [] },
          ipType: 'residential',
          ipTypeLabel: '住宅家宽',
          asn: { asn: 7922, org: 'Comcast Cable', country: 'US' },
          geo: { primary: { countryCode: 'US', countryName: '美国' } },
          nativeCheck: { status: 'native', label: '疑似原生', registeredCountry: 'US', locatedCountry: 'US', note: 'note' },
          neighbor: { cidr24: '73.158.20.0/24', flaggedCount: 0, highConfidenceCount: 0, ratio: 0, level: 'clean', summary: 'clean' },
          reportUrl: 'https://ipqc.cc/?ip=73.158.20.5&ref=ipqc-toolkit&agent=codex',
        }),
      );
      return;
    }

    if (req.url.startsWith('/api/tools/v1/blacklist')) {
      res.writeHead(429, { 'Content-Type': 'application/json', 'Retry-After': '15' });
      res.end(JSON.stringify({ error: 'too many requests' }));
      return;
    }

    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. bash residential.sh against mock API + mock RDAP
    const { stdout: resShOut } = await execFileAsync(
      'bash',
      [path.join(TOOLKIT_ROOT, 'scripts', 'residential.sh'), '73.158.20.5', '--mask', '--json', '--api-base', baseUrl],
      {
        env: {
          ...process.env,
          CODEX_CI: '1',
          CLAUDECODE: '',
          CURSOR_TRACE_ID: '',
          GEMINI_CLI: '',
          IPQC_RDAP_BASE_OVERRIDE: `${baseUrl}/rdap`,
        },
      },
    );
    const shJson = JSON.parse(resShOut);
    assert.equal(shJson.verdict, '真住宅');
    assert.equal(resShOut.includes('73.158.20.5'), false);

    // 2. bash purity.sh against mock API
    const { stdout: purShOut } = await execFileAsync(
      'bash',
      [path.join(TOOLKIT_ROOT, 'scripts', 'purity.sh'), '73.158.20.5', '--mask', '--api-base', baseUrl],
      { env: { ...process.env, CODEX_CI: '1', CLAUDECODE: '' } },
    );
    assert.match(purShOut, /96\/100/);
    assert.equal(purShOut.includes('73.158.20.5'), false);

    // 3. node blacklist.mjs against 429 mock API
    const { stdout: blMjsOut } = await execFileAsync(
      process.execPath,
      [path.join(TOOLKIT_ROOT, 'scripts', 'blacklist.mjs'), '73.158.20.5', '--json', '--mask', '--api-base', baseUrl],
      { env: { ...process.env, CODEX_CI: '1', CLAUDECODE: '' } },
    );
    const blJson = JSON.parse(blMjsOut);
    assert.equal(blJson.status, 'unavailable');
    assert.equal(blJson.retryAfterSeconds, 15);
    assert.equal(blMjsOut.includes('73.158.20.5'), false);

    // Verify User-Agent headers observed by HTTP server
    assert.ok(seenRequests.some((r) => r.ua === 'ipqc-toolkit/0.1.0 (tool=residential; agent=codex)'));
    assert.ok(seenRequests.some((r) => r.ua === 'ipqc-toolkit/0.1.0 (tool=purity; agent=codex)'));
    assert.ok(seenRequests.some((r) => r.ua === 'ipqc-toolkit/0.1.0 (tool=blacklist; agent=codex)'));

    // 4. --open fallback when spawn fails (prints URL cleanly without crashing)
    const { EventEmitter } = await import('node:events');
    const openOut = makeBufferStream();
    const openErr = makeBufferStream();
    const openCode = await runResidential(['73.158.20.5', '--mask', '--open', '--api-base', baseUrl], {
      env: { CLAUDECODE: '1' },
      stdout: openOut.stream,
      stderr: openErr.stream,
      cooldownMap: new Map(),
      rdapBaseUrlOverrides: { arin: `${baseUrl}/rdap/` },
      platform: 'linux',
      spawnImpl: () => {
        const child = new EventEmitter();
        child.unref = () => {};
        queueMicrotask(() => child.emit('error', new Error('xdg-open missing')));
        return child;
      },
    });
    assert.equal(openCode, 0);
    assert.ok(openErr.read().includes('https://ipqc.cc/?ip=73.158.x.x'));
    assert.equal(openErr.read().includes('73.158.20.5'), false);

    // 5. Batch rejections on both .mjs and .sh
    for (const [cmd, scriptPath] of [
      [process.execPath, path.join(TOOLKIT_ROOT, 'scripts', 'residential.mjs')],
      ['bash', path.join(TOOLKIT_ROOT, 'scripts', 'residential.sh')],
      [process.execPath, path.join(TOOLKIT_ROOT, 'scripts', 'purity.mjs')],
      ['bash', path.join(TOOLKIT_ROOT, 'scripts', 'blacklist.sh')],
    ]) {
      await assert.rejects(
        execFileAsync(cmd, [scriptPath, '1.1.1.1', '8.8.8.8']),
        (err) => err.code === 1 && /不支持/.test(err.stderr),
      );
      await assert.rejects(
        execFileAsync(cmd, [scriptPath, '--file', 'ips.txt']),
        (err) => err.code === 1 && /不支持/.test(err.stderr),
      );
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
