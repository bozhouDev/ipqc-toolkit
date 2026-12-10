import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearRdapCooldowns,
  lookupLocalRdap,
  parseRetryAfterSeconds,
} from '../lib/rdap-local.mjs';
import { resolveRdapRegistry } from '../lib/rules-bundle.mjs';

function makeResponse({ status = 200, headers = {}, body = '', url = '' }) {
  const headerMap = new Headers(headers);
  return {
    status,
    url,
    headers: headerMap,
    async text() {
      return typeof body === 'string' ? body : JSON.stringify(body);
    },
  };
}

test('resolveRdapRegistry routes all 5 RIRs and excludes private/reserved IPs', () => {
  assert.equal(resolveRdapRegistry('73.158.20.5').registry, 'arin');
  assert.equal(resolveRdapRegistry('95.31.18.119').registry, 'ripe');
  assert.equal(resolveRdapRegistry('116.14.10.5').registry, 'apnic');
  assert.equal(resolveRdapRegistry('200.160.2.3').registry, 'lacnic');
  assert.equal(resolveRdapRegistry('196.216.2.1').registry, 'afrinic');
  assert.equal(resolveRdapRegistry('2606:4700:4700::1111').registry, 'arin');
  assert.equal(resolveRdapRegistry('2a00:1450::1').registry, 'ripe');

  for (const priv of ['10.0.0.1', '192.168.1.1', '100.64.1.1', '127.0.0.1', '::1', 'fe80::1']) {
    assert.equal(resolveRdapRegistry(priv), null);
  }
});

test('lookupLocalRdap strips personal entities, rejects RIPE kind=individual, and handles APNIC missing registrant', async () => {
  // RIPE mntner kind=individual must NOT be accepted as directRegistrant
  const ripeRes = await lookupLocalRdap('95.31.18.119', {
    cooldownMap: new Map(),
    fetchImpl: async () =>
      makeResponse({
        status: 200,
        body: {
          handle: '95.31.0.0 - 95.31.255.255',
          name: 'CORBINA-BROADBAND-STATIC',
          type: 'ASSIGNED PA',
          status: ['active'],
          startAddress: '95.31.0.0',
          endAddress: '95.31.255.255',
          remarks: [{ description: ['Broadband static subscriber pool', 'Contact: secret@example.org'] }],
          notices: [{ title: 'Terms', description: ['RIPE terms'] }],
          entities: [
            {
              handle: 'CORBINA-MNT',
              roles: ['registrant'],
              vcardArray: [
                'vcard',
                [
                  ['kind', {}, 'text', 'individual'],
                  ['fn', {}, 'text', 'Ivan Petrov'],
                  ['email', {}, 'text', 'ivan@example.org'],
                ],
              ],
            },
          ],
        },
      }),
  });

  assert.equal(ripeRes.status, 'ok');
  assert.equal(ripeRes.registry, 'ripe');
  assert.equal(ripeRes.directRegistrant, null);
  assert.deepEqual(ripeRes.keywordTags, {
    hosting: [],
    access: ['BROADBAND', 'POOL'],
    static: ['STATIC'],
  });
  // Verify NO raw remarks, entities, notices, or personal emails exist anywhere in returned object
  const serialized = JSON.stringify(ripeRes);
  assert.equal(serialized.includes('Ivan Petrov'), false);
  assert.equal(serialized.includes('secret@example.org'), false);
  assert.equal(serialized.includes('RIPE terms'), false);
  assert.equal('remarks' in ripeRes, false);
  assert.equal('entities' in ripeRes, false);
  assert.equal('notices' in ripeRes, false);

  // APNIC without registrant entity
  const apnicRes = await lookupLocalRdap('116.14.10.5', {
    cooldownMap: new Map(),
    fetchImpl: async () =>
      makeResponse({
        status: 200,
        body: {
          handle: '116.14.0.0 - 116.15.255.255',
          name: 'SINGTEL-FIBRE-116-14-10-0',
          type: 'ALLOCATED NON-PORTABLE',
          status: ['active'],
          remarks: [{ description: ['SINGNET BROADBAND'] }],
          entities: [
            {
              handle: 'ABUSE-SG',
              roles: ['abuse'],
              vcardArray: ['vcard', [['kind', {}, 'text', 'group'], ['fn', {}, 'text', 'Abuse']]],
            },
          ],
        },
      }),
  });
  assert.equal(apnicRes.status, 'ok');
  assert.equal(apnicRes.directRegistrant, null);
  assert.ok(apnicRes.keywordTags.access.includes('BROADBAND'));
});

test('lookupLocalRdap follows LACNIC -> registro.br 307 redirect and reads >100KB payloads without truncation', async () => {
  const hugeDelegations = Array.from({ length: 7000 }, (_, i) => `190.210.${i % 256}.0/24`);
  const largePayload = {
    handle: '190.210.0.0/16',
    name: '22817',
    type: 'ASSIGNED',
    status: ['active'],
    startAddress: '200.160.0.0',
    endAddress: '200.160.3.255',
    lacnic_reverseDelegations: hugeDelegations,
    entities: [
      {
        handle: 'NICBR',
        roles: ['registrant'],
        vcardArray: [
          'vcard',
          [
            ['kind', {}, 'text', 'org'],
            ['fn', {}, 'text', 'NIC.BR'],
          ],
        ],
      },
    ],
  };
  const bodyStr = JSON.stringify(largePayload);
  assert.ok(bodyStr.length > 100_000, `Expected >100KB payload, got ${bodyStr.length}`);

  const seenUrls = [];
  const res = await lookupLocalRdap('200.160.2.3', {
    cooldownMap: new Map(),
    fetchImpl: async (url) => {
      seenUrls.push(url);
      if (url.startsWith('https://rdap.lacnic.net/')) {
        return makeResponse({
          status: 307,
          headers: { location: 'https://rdap.registro.br/ip/200.160.2.3' },
        });
      }
      return makeResponse({
        status: 200,
        url,
        body: bodyStr,
      });
    },
  });

  assert.deepEqual(seenUrls, [
    'https://rdap.lacnic.net/rdap/ip/200.160.2.3',
    'https://rdap.registro.br/ip/200.160.2.3',
  ]);
  assert.equal(res.status, 'ok');
  assert.equal(res.registry, 'registro_br');
  assert.equal(res.directRegistrant?.name, 'NIC.BR');
  assert.equal(res.officialUrl, 'https://rdap.registro.br/ip/200.160.2.3');
});

test('lookupLocalRdap detects rwhoisHint from ARIN remarks without retaining remarks text', async () => {
  const res = await lookupLocalRdap('207.241.90.40', {
    cooldownMap: new Map(),
    fetchImpl: async () =>
      makeResponse({
        status: 200,
        body: {
          handle: 'NET-207-241-0-0-1',
          name: 'NTTA-207-241',
          type: 'DIRECT ALLOCATION',
          status: ['active'],
          remarks: [
            {
              title: 'Registration Comments',
              description: [
                'Reassignment information for this block is',
                'available at rwhois.gin.ntt.net port 4321',
              ],
            },
          ],
          entities: [
            {
              handle: 'NTTAM-1',
              roles: ['registrant'],
              vcardArray: [
                'vcard',
                [
                  ['kind', {}, 'text', 'org'],
                  ['fn', {}, 'text', 'NTT America, Inc.'],
                ],
              ],
            },
          ],
        },
      }),
  });

  assert.equal(res.status, 'ok');
  assert.equal(res.rwhoisHint, true);
  assert.equal(JSON.stringify(res).includes('4321'), false);
});

test('lookupLocalRdap enforces HTTP 429 Retry-After cooldown and timeout degradation with officialUrl', async () => {
  assert.equal(parseRetryAfterSeconds('45'), 45);
  assert.equal(parseRetryAfterSeconds('Wed, 21 Oct 2026 07:28:15 GMT', Date.parse('Wed, 21 Oct 2026 07:28:00 GMT')), 15);

  const cooldownMap = new Map();
  let nowMs = 1_700_000_000_000;
  let fetchCount = 0;

  const first = await lookupLocalRdap('73.158.20.5', {
    cooldownMap,
    nowFn: () => nowMs,
    fetchImpl: async () => {
      fetchCount += 1;
      return makeResponse({ status: 429, headers: { 'Retry-After': '30' } });
    },
  });

  assert.equal(first.status, 'unavailable');
  assert.equal(first.rateLimited, true);
  assert.equal(first.retryAfterSeconds, 30);
  assert.match(first.officialUrl, /^https:\/\/search\.arin\.net\/rdap\/\?query=73\.158\.20\.5/);
  assert.equal(fetchCount, 1);

  // Within cooldown window -> MUST NOT hit network again
  nowMs += 10_000;
  const second = await lookupLocalRdap('73.158.20.6', {
    cooldownMap,
    nowFn: () => nowMs,
    fetchImpl: async () => {
      fetchCount += 1;
      return makeResponse({ status: 200, body: {} });
    },
  });
  assert.equal(second.status, 'unavailable');
  assert.equal(second.rateLimited, true);
  assert.equal(second.retryAfterSeconds, 20);
  assert.equal(fetchCount, 1);

  // After cooldown expires -> proceeds again
  nowMs += 25_000;
  const third = await lookupLocalRdap('73.158.20.6', {
    cooldownMap,
    nowFn: () => nowMs,
    fetchImpl: async () => {
      fetchCount += 1;
      return makeResponse({ status: 200, body: { handle: 'NET-73', name: 'BAYAREA-CPE' } });
    },
  });
  assert.equal(third.status, 'ok');
  assert.equal(fetchCount, 2);

  // Timeout degradation
  clearRdapCooldowns(cooldownMap);
  const timedOut = await lookupLocalRdap('196.216.2.1', {
    cooldownMap,
    timeoutMs: 30,
    fetchImpl: (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => {
          const err = new Error('The operation was aborted');
          err.name = 'AbortError';
          reject(err);
        });
      }),
  });
  assert.equal(timedOut.status, 'unavailable');
  assert.equal(timedOut.registry, 'afrinic');
  assert.match(timedOut.reason, /超时/);
  assert.equal(timedOut.officialUrl, 'https://afrinic.net/whois?searchtext=196.216.2.1');
});
