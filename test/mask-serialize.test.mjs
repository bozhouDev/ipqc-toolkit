import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBlacklistJsonPayload,
  buildPurityJsonPayload,
  buildResidentialJsonPayload,
  maskIp,
  maskStringIps,
} from '../lib/mask-serialize.mjs';

test('maskIp masks IPv4, standard IPv6, compressed IPv6, and IPv4-mapped IPv6', () => {
  assert.equal(maskIp('73.158.20.5'), '73.158.x.x');
  assert.equal(maskIp('2001:db8:85a3::8a2e:370:7334'), '2001:db8::xxxx');
  assert.equal(maskIp('2606:4700:4700::1111'), '2606:4700::xxxx');
  assert.equal(maskIp('::1'), '::xxxx');
  assert.equal(maskIp('::ffff:73.158.20.5'), '::ffff:73.158.x.x');
});

test('maskStringIps recursively masks IPv4/IPv6 literals in prose, PTRs, and URL ?ip= parameters', () => {
  const input =
    'IP 73.158.20.5 PTR c-73-158-20-5.hsd1.ca.comcast.net 官方：https://search.arin.net/rdap/?query=73.158.20.5 报告：https://ipqc.cc/?ip=73.158.20.5&ref=ipqc-toolkit&agent=claude-code';
  const masked = maskStringIps(input, { knownIp: '73.158.20.5' });
  assert.equal(masked.includes('73.158.20.5'), false);
  assert.equal(masked.includes('73-158-20-5'), false);
  assert.ok(masked.includes('73.158.x.x'));
  assert.ok(masked.includes('c-73-158-x-x.hsd1.ca.comcast.net'));
  assert.ok(masked.includes('?ip=73.158.x.x'));

  const v6Url =
    '查看 https://ipqc.cc/?ip=2001%3Adb8%3A85a3%3A%3A8a2e%3A370%3A7334&ref=ipqc-toolkit&agent=codex 和 https://rdap.lacnic.net/rdap/ip/2001:db8::1';
  const maskedV6 = maskStringIps(v6Url);
  assert.equal(maskedV6.includes('8a2e'), false);
  assert.equal(maskedV6.includes('7334'), false);
  assert.equal(maskedV6.includes('2001:db8::1'), false);
  assert.ok(maskedV6.includes('2001%3Adb8%3A%3Axxxx') || maskedV6.includes('2001:db8::xxxx'));
});

test('buildResidentialJsonPayload enforces strict whitelist (no raw RDAP/API keys) and masks all fields under --mask', () => {
  const contaminatedEvaluation = {
    ruleBundleVersion: '2026.12.10-v1',
    verdict: '无法确认',
    rawRdap: { secret: 'should never appear' },
    entities: [{ vcardArray: ['email', 'person@example.org'] }],
    gates: {
      networkAttribution: {
        status: 'pass',
        reasonCode: 'residential_network',
        tags: ['residential'],
        summary: '归属家宽 73.158.20.5',
        evidence: ['AS7922 (Comcast)', 'IP=73.158.20.5'],
        rawPayload: { whoami: '73.158.20.5' },
      },
      prefixAttribution: {
        status: 'unknown',
        reasonCode: 'registry_unavailable',
        tags: ['arin', 'registry_unavailable'],
        summary: '注册局暂不可用',
        evidence: ['官方查询链接：https://search.arin.net/rdap/?query=73.158.20.5'],
        directRegistrant: { name: 'Raw Object Should Drop' },
      },
      registryContent: {
        status: 'unknown',
        reasonCode: 'registry_unavailable',
        tags: ['arin'],
        summary: '注册局暂不可用',
        evidence: ['官方查询链接：https://rdap.lacnic.net/rdap/ip/2001:db8:85a3::1'],
        remarks: ['RAW REMARKS TEXT SHOULD NEVER SERIALIZE'],
      },
      reverseDns: {
        status: 'unknown',
        reasonCode: 'ptr_missing',
        tags: ['ptr:nxdomain'],
        summary: '无 PTR',
        evidence: ['NXDOMAIN (73.158.20.5)'],
        hostname: 'c-73-158-20-5.hsd1.ca.comcast.net',
      },
    },
  };

  const out = buildResidentialJsonPayload(contaminatedEvaluation, {
    reportUrl: 'https://ipqc.cc/?ip=73.158.20.5&ref=ipqc-toolkit&agent=claude-code',
    ruleVersion: '2026.12.10-v1',
    mask: true,
    knownIp: '73.158.20.5',
  });

  // Strict top-level key whitelist
  assert.deepEqual(Object.keys(out).sort(), [
    'disclaimer',
    'gates',
    'reportUrl',
    'ruleVersion',
    'verdict',
  ]);
  // Strict per-gate key whitelist
  for (const gate of Object.values(out.gates)) {
    assert.deepEqual(Object.keys(gate).sort(), ['evidence', 'reasonCode', 'status', 'tags']);
  }

  const jsonStr = JSON.stringify(out);
  assert.equal(jsonStr.includes('73.158.20.5'), false);
  assert.equal(jsonStr.includes('2001:db8:85a3::1'), false);
  assert.equal(jsonStr.includes('RAW REMARKS TEXT'), false);
  assert.equal(jsonStr.includes('should never appear'), false);
  assert.equal(jsonStr.includes('person@example.org'), false);
  assert.equal(jsonStr.includes('Raw Object Should Drop'), false);
  assert.ok(out.reportUrl.includes('?ip=73.158.x.x'));
});

test('purity & blacklist strict serializers whitelist fields and mask target IPs while preserving DNSBL 127.0.0.x codes', () => {
  const purity = buildPurityJsonPayload(
    {
      ip: '73.158.20.5',
      version: 4,
      isPrivate: false,
      modelVersion: 'v1.5',
      rawInternalField: 'drop-me',
      score: {
        value: 95,
        grade: 'extremely_clean',
        label: '极度纯净',
        riskScore: 5,
        riskLabel: '极低风险',
        verdict: '干净',
        insufficientEvidence: false,
        appliedCap: null,
        breakdown: [
          {
            id: 'clean',
            label: '家宽特征',
            reason: '命中家宽 73.158.20.5',
            delta: 0,
            source: 'ipqc',
            severity: 'info',
            category: 'type',
            secretExtra: 'drop',
          },
        ],
      },
      ipType: 'residential',
      ipTypeLabel: '住宅家宽',
      asn: { asn: 7922, org: 'Comcast Cable', country: 'US', internalOnly: true },
      geo: { primary: { countryCode: 'US', countryName: '美国', region: 'CA', city: 'San Jose' }, sources: [{ secret: 1 }] },
      nativeCheck: { status: 'native', label: '疑似原生', registeredCountry: 'US', locatedCountry: 'US', note: 'note' },
      neighbor: { cidr24: '73.158.20.0/24', flaggedCount: 0, highConfidenceCount: 0, ratio: 0, level: 'clean', summary: 'clean 73.158.20.0/24' },
      reportUrl: 'https://ipqc.cc/?ip=73.158.20.5&ref=ipqc-toolkit&agent=claude-code',
    },
    { mask: true, knownIp: '73.158.20.5' },
  );

  const purityStr = JSON.stringify(purity);
  assert.equal(purityStr.includes('73.158.20.5'), false);
  assert.equal(purityStr.includes('73.158.20.0'), false);
  assert.equal(purityStr.includes('drop-me'), false);
  assert.equal('rawInternalField' in purity, false);
  assert.equal(purity.ip, '73.158.x.x');
  assert.equal(purity.neighbor.cidr24, '73.158.x.x/24');

  const blacklist = buildBlacklistJsonPayload(
    {
      ip: '45.76.1.1',
      version: 4,
      isPrivate: false,
      modelVersion: 'v1.5',
      dnsblParserVersion: 2,
      stats: { applicable: 9, succeeded: 9, listed: 1, failed: 0 },
      zones: [
        {
          zoneId: 'dronebl',
          name: 'DroneBL',
          category: 'proxy_abuse',
          status: 'listed',
          code: '127.0.0.8',
          meaning: '开放 SOCKS 代理节点（DroneBL 127.0.0.8）',
          rawDnsAnswer: 'should-be-dropped',
        },
      ],
      offlineLists: {
        ipsumHits: 0,
        inBitwire: false,
        inBitwireInbound: false,
        inSpamhausDrop: false,
        inAsnDrop: false,
        isTorExit: false,
        isBotProxy: false,
      },
      blacklistHitCount: 1,
      blacklistSummary: '45.76.1.1 命中 1 项',
      reportUrl: 'https://ipqc.cc/?ip=45.76.1.1&ref=ipqc-toolkit&agent=cursor',
    },
    { mask: true, knownIp: '45.76.1.1' },
  );

  const blStr = JSON.stringify(blacklist);
  assert.equal(blStr.includes('45.76.1.1'), false);
  assert.equal(blStr.includes('should-be-dropped'), false);
  assert.equal(blacklist.ip, '45.76.x.x');
  assert.equal(blacklist.grouped.proxy_abuse[0].code, '127.0.0.8');
});
