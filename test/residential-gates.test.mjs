import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateFourGates,
  evaluateGate1NetworkAttribution,
  evaluateGate2PrefixAttribution,
  evaluateGate3RegistryContent,
  evaluateGate4ReverseDns,
  RULE_BUNDLE_VERSION,
} from '../lib/residential-rules.mjs';
import {
  areSameIspOrg,
  extractRegistryKeywordTags,
  matchCuratedCloudHostingOrg,
  matchCuratedHostingPtrSuffix,
  matchCuratedIpLeasingOrg,
} from '../lib/rules-bundle.mjs';

function makeRegistry(overrides = {}) {
  return {
    registry: 'arin',
    status: 'ok',
    handle: 'NET-73-158-0-0-1',
    name: 'BAYAREA-CPE-48',
    rawType: 'ASSIGNMENT',
    rdapStatus: ['active'],
    range: { start: '73.158.0.0', end: '73.158.255.255' },
    directRegistrant: {
      name: 'Comcast IP Services, L.L.C.',
      handle: 'C05724108',
      source: 'ARIN RDAP',
    },
    curatedMatch: null,
    keywordTags: { hosting: [], access: ['CPE'], static: [] },
    rwhoisHint: false,
    officialUrl: 'https://search.arin.net/rdap/?query=73.158.20.5',
    ...overrides,
  };
}

function makePtr(overrides = {}) {
  return {
    status: 'found',
    hostname: 'c-73-158-20-5.hsd1.ca.comcast.net',
    forwardConfirmed: true,
    ownershipVerified: true,
    ...overrides,
  };
}

test('curated lists enforce word boundaries, DNS label boundaries, and Google Fiber exclusion', () => {
  assert.equal(matchCuratedCloudHostingOrg('Google Fiber Inc.'), null);
  assert.match(matchCuratedCloudHostingOrg('Google LLC').entry, /Google Cloud/);
  assert.equal(matchCuratedIpLeasingOrg('IPXO LLC').entry, 'IPXO');
  assert.equal(matchCuratedIpLeasingOrg('InterLIR GmbH').entry, 'InterLIR');

  const antiSpoof = extractRegistryKeywordTags(
    'NETVIGATOR TORONTO OPERATOR ICLOUD COLORADO OKLAHOMA',
  );
  assert.deepEqual(antiSpoof, { hosting: [], access: [], static: [] });

  assert.equal(matchCuratedHostingPtrSuffix('evilamazonaws.com'), null);
  assert.equal(matchCuratedHostingPtrSuffix('compute.amazonaws.com.evil.org'), null);
  assert.match(
    matchCuratedHostingPtrSuffix('ec2-1-2-3-4.compute-1.amazonaws.com').provider,
    /AWS/,
  );

  assert.equal(
    areSameIspOrg('Comcast Cable Communications, LLC', 'Comcast IP Services, L.L.C.').matched,
    true,
  );
  assert.equal(areSameIspOrg('Charter Communications', 'Spectrum').matched, true);
  assert.equal(areSameIspOrg('Comcast Cable', 'Random Hosting LLC').matched, false);
});

test('Gate 1 handles all network classes and mobile non-residential wording', () => {
  assert.equal(evaluateGate1NetworkAttribution({ ipType: 'residential' }).status, 'pass');
  assert.equal(evaluateGate1NetworkAttribution({ ipType: 'isp_unverified' }).status, 'pass');
  assert.equal(evaluateGate1NetworkAttribution({ ipType: 'unknown' }).status, 'unknown');

  const mobile = evaluateGate1NetworkAttribution({ ipType: 'mobile' });
  assert.equal(mobile.status, 'fail');
  assert.match(mobile.summary, /移动网络不算住宅/);

  for (const ipType of ['datacenter', 'business', 'education', 'government']) {
    assert.equal(evaluateGate1NetworkAttribution({ ipType }).status, 'fail');
  }
  assert.equal(
    evaluateGate1NetworkAttribution({ ipType: 'business', ipTypeReasonCode: 'backbone_transit' })
      .status,
    'fail',
  );
  assert.equal(
    evaluateGate1NetworkAttribution({ ipType: 'residential', flags: { isTor: true } }).status,
    'fail',
  );
  assert.equal(
    evaluateGate1NetworkAttribution({ ipType: 'residential', flags: { isVpn: true } }).status,
    'fail',
  );
  assert.equal(
    evaluateGate1NetworkAttribution({ ipType: 'residential', flags: { isProxy: true } }).status,
    'fail',
  );
  assert.equal(
    evaluateGate1NetworkAttribution({ ipType: 'residential', isPrivate: true }).status,
    'fail',
  );
});

test('Gate 2 & Gate 3 enforce curated lists, leasing/rwhois/STATIC as unknown, and officialUrl on unavailable', () => {
  // Comcast alias match -> pass
  assert.equal(
    evaluateGate2PrefixAttribution({
      asn: { asn: 7922, org: 'Comcast Cable Communications, LLC' },
      registry: makeRegistry(),
    }).status,
    'pass',
  );

  // IP leasing -> unknown (never fail alone)
  assert.equal(
    evaluateGate2PrefixAttribution({
      asn: { asn: 206092, org: 'Customer Net' },
      registry: makeRegistry({
        directRegistrant: { name: 'IPXO LLC', handle: 'IPXO', source: 'RIPE RDAP' },
      }),
    }).status,
    'unknown',
  );

  // rwhoisHint -> unknown even when org names match
  assert.equal(
    evaluateGate2PrefixAttribution({
      asn: { asn: 2914, org: 'NTT America, Inc.' },
      registry: makeRegistry({
        directRegistrant: { name: 'NTT America, Inc.', handle: 'NTTAM', source: 'ARIN RDAP' },
        rwhoisHint: true,
      }),
    }).status,
    'unknown',
  );

  // Unavailable RDAP -> unknown with official query link
  const unavail2 = evaluateGate2PrefixAttribution({
    asn: { asn: 7922, org: 'Comcast Cable' },
    registry: makeRegistry({ status: 'unavailable', reason: 'HTTP 429' }),
  });
  assert.equal(unavail2.status, 'unknown');
  assert.ok(unavail2.evidence.some((e) => e.includes('https://search.arin.net/rdap/')));

  // Gate 3: BROADBAND + STATIC -> unknown with 固定 IP 宽带
  const staticBb = evaluateGate3RegistryContent({
    registry: makeRegistry({
      name: 'CORBINA-BROADBAND-STATIC',
      keywordTags: { hosting: [], access: ['BROADBAND'], static: ['STATIC'] },
    }),
  });
  assert.equal(staticBb.status, 'unknown');
  assert.match(staticBb.summary, /固定 IP 宽带/);
});

test('Gate 4 & evaluateFourGates merge all 5 benchmark patterns strictly per Section 2.3', () => {
  // Unconfirmed FCrDNS hosting suffix -> unknown (prevents spoofing)
  assert.equal(
    evaluateGate4ReverseDns({
      ptr: makePtr({
        hostname: '45.76.1.1.vultrusercontent.com',
        forwardConfirmed: false,
        ownershipVerified: false,
      }),
    }).status,
    'unknown',
  );

  // 1. Comcast (all 4 pass) -> 真住宅
  const comcast = evaluateFourGates({
    ipType: 'residential',
    ipTypeReasonCode: 'known_residential_whitelist',
    asn: { asn: 7922, org: 'Comcast Cable Communications, LLC' },
    ptr: makePtr(),
    registry: makeRegistry(),
  });
  assert.equal(comcast.verdict, '真住宅');
  assert.equal(comcast.ruleBundleVersion, RULE_BUNDLE_VERSION);
  assert.equal(comcast.passedGates.length, 4);

  // 2. Vultr (Gate 1, 2, 4 fail) -> 不是住宅
  const vultr = evaluateFourGates({
    ipType: 'datacenter',
    asn: { asn: 20473, org: 'The Constant Company, LLC' },
    flags: { isDatacenter: true },
    ptr: makePtr({
      hostname: '45-76-1-1.vultrusercontent.com',
      forwardConfirmed: true,
      ownershipVerified: false,
    }),
    registry: makeRegistry({
      name: 'NET-45-76-0-0-23',
      directRegistrant: { name: 'Vultr Holdings, LLC', handle: 'VHL', source: 'ARIN RDAP' },
      keywordTags: { hosting: [], access: [], static: [] },
    }),
  });
  assert.equal(vultr.verdict, '不是住宅');
  assert.deepEqual(vultr.failedGates, [
    'network_attribution',
    'prefix_attribution',
    'reverse_dns',
  ]);

  // 3. Beeline (fixed broadband + isolated static PTR + missing kind=org) -> 无法确认
  const beeline = evaluateFourGates({
    ipType: 'residential',
    asn: { asn: 3216, org: 'PJSC VimpelCom' },
    ptr: makePtr({
      hostname: '95.31.18.119.static.corbina.ru',
      forwardConfirmed: true,
      ownershipVerified: false,
    }),
    neighborPtr: {
      applicable: true,
      sampled: 8,
      found: 8,
      sameTemplate: 8,
      template: null,
    },
    registry: makeRegistry({
      registry: 'ripe',
      name: 'CORBINA-BROADBAND-STATIC',
      rawType: 'ASSIGNED PA',
      directRegistrant: null,
      keywordTags: { hosting: [], access: ['BROADBAND'], static: ['STATIC'] },
    }),
  });
  assert.equal(beeline.verdict, '无法确认');
  assert.deepEqual(beeline.failedGates, []);
  assert.deepEqual(beeline.unknownGates, [
    'prefix_attribution',
    'registry_content',
    'reverse_dns',
  ]);

  // 4. Hetzner (Gate 1, 3, 4 fail) -> 不是住宅
  const hetzner = evaluateFourGates({
    ipType: 'datacenter',
    asn: { asn: 24940, org: 'Hetzner Online GmbH' },
    flags: { isDatacenter: true },
    ptr: makePtr({
      hostname: 'static.1.1.9.5.clients.your-server.de',
      forwardConfirmed: true,
      ownershipVerified: false,
    }),
    registry: makeRegistry({
      registry: 'ripe',
      name: 'HETZNER-fsn1-dc7',
      rawType: 'ASSIGNED PA',
      directRegistrant: null,
      keywordTags: { hosting: ['DATACENTER'], access: [], static: [] },
    }),
  });
  assert.equal(hetzner.verdict, '不是住宅');
  assert.ok(hetzner.failedGates.includes('registry_content'));

  // 5. NTT backbone -> 不是住宅 (Gate 1 fails even with rwhoisHint=true on Gate 2)
  const ntt = evaluateFourGates({
    ipType: 'business',
    ipTypeReasonCode: 'backbone_transit',
    asn: { asn: 2914, org: 'NTT America, Inc.' },
    ptr: { status: 'nxdomain', hostname: null, forwardConfirmed: false, ownershipVerified: false },
    registry: makeRegistry({
      name: 'NTTA-207-241',
      rawType: 'DIRECT ALLOCATION',
      directRegistrant: { name: 'NTT America, Inc.', handle: 'NTTAM', source: 'ARIN RDAP' },
      keywordTags: { hosting: [], access: [], static: [] },
      rwhoisHint: true,
    }),
  });
  assert.equal(ntt.verdict, '不是住宅');
  assert.deepEqual(ntt.failedGates, ['network_attribution']);
});
