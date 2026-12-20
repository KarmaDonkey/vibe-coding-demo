// The guard in kit/core.js: real names are refused in every text field.
// The real list holds only fingerprints, so these tests use a made-up word of their own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../kit/core.js', import.meta.url), 'utf8');
const part = src.split('/* guard:start */')[1].split('/* guard:end */')[0];
const G = {};
vm.runInNewContext(part + '; this.BLOCKED = BLOCKED; this.isBlocked = isBlocked; this.fingerprint = fingerprint;', G);
const list = [G.fingerprint('Gloomcorp')];

test('the real list is not empty and holds fingerprints, not names', () => {
  assert.ok(G.BLOCKED.length >= 1);
  for (const b of G.BLOCKED) assert.deepEqual(Object.keys(b).sort(), ['h', 'n']);
});

test('a refused name is caught however it is written', () => {
  for (const t of ['Gloomcorp', 'gloomcorp', 'GLOOM CORP', 'Gloom-Corp', 'The gl00mc0rp report', 'g.l.o.o.m.c.o.r.p', 'Glöömcorp'])
    assert.ok(G.isBlocked(t, list), t);
});

test('ordinary Utopia text is allowed', () => {
  for (const t of ['Bank of Utopia', 'Lighthouse Fund annual review', 'Gloom', 'corporate plan', ''])
    assert.ok(!G.isBlocked(t, list), t);
});
