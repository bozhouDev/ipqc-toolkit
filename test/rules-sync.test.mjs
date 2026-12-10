import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import * as bundle from '../lib/rules-bundle.mjs';
import { checkBundleAgainstIpqc, loadUpstreamIpqcRules } from '../scripts/sync-from-ipqc.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOOLKIT_ROOT = path.resolve(__dirname, '..');
const UPSTREAM_IPQC_DIR = process.env.IPQC_REPO_DIR || path.resolve(TOOLKIT_ROOT, '..', 'ipqc');

test('rules bundle matches upstream ipqc curated-lists.ts, rules.ts, and rdap-bootstrap.ts', async () => {
  assert.equal(bundle.RULE_BUNDLE_VERSION, '2026.12.10-v1');
  assert.equal(bundle.RDAP_BOOTSTRAP_VERSION, 'iana-cc0:v4=2019-06-07,v6=2024-11-01');

  assert.ok(fs.existsSync(UPSTREAM_IPQC_DIR), `Expected upstream ipqc repo at ${UPSTREAM_IPQC_DIR}`);
  const upstream = loadUpstreamIpqcRules(UPSTREAM_IPQC_DIR);
  assert.equal(bundle.RULE_BUNDLE_VERSION, upstream.RULE_BUNDLE_VERSION);
  assert.equal(bundle.RDAP_BOOTSTRAP_VERSION, upstream.RDAP_BOOTSTRAP_VERSION);

  const check = await checkBundleAgainstIpqc(UPSTREAM_IPQC_DIR);
  assert.equal(check.ok, true, `Mismatched keys: ${check.mismatches.join(', ')}`);

  const { stdout } = await execFileAsync(
    process.execPath,
    [path.join(TOOLKIT_ROOT, 'scripts', 'sync-from-ipqc.mjs'), '--check', '--ipqc-dir', UPSTREAM_IPQC_DIR],
    { cwd: TOOLKIT_ROOT },
  );
  assert.match(stdout, /OK: ruleBundleVersion=2026\.12\.10-v1/);
});

test('documentation complies with canonical link and content guardrails', () => {
  const docs = [
    'SKILL.md',
    'README.md',
    'README.en.md',
    path.join('references', 'residential-ip.md'),
  ];
  for (const relPath of docs) {
    const content = fs.readFileSync(path.join(TOOLKIT_ROOT, relPath), 'utf8');
    // Must not link to /?ip= pages
    assert.equal(/https?:\/\/ipqc\.cc\/\?ip=/i.test(content), false, `${relPath} must not link to /?ip=`);
    // Must not mention competitors
    assert.equal(
      /\b(?:ipinfo\.io|bgp\.he\.net|scamalytics|ipqualityscore|ip2location|maxmind)\b/i.test(content),
      false,
      `${relPath} must not name competitors`,
    );
    // Must not claim "能用" (SKILL.md may only state the prohibition "不说“能用”")
    const strippedProhibition = content.replace(/不说“能用”/g, '');
    assert.equal(strippedProhibition.includes('能用'), false, `${relPath} must not claim 能用`);
    // Must not contain a Privacy section
    assert.equal(/^##\s*.*(?:隐私|Privacy)/im.test(content), false, `${relPath} must not have a privacy section`);
  }
});
