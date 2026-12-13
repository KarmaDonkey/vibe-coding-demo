// Who sees what: a case handler sees less, a manager sees more.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp } from './load-app.mjs';

const { CONFIG, Core } = loadApp();
const user = (id) => CONFIG.users.find((u) => u.id === id);
const all = CONFIG.sampleBookings;

test('every user has a known role, and there is at least one of each', () => {
  for (const u of CONFIG.users) assert.ok(CONFIG.roles[u.role], u.name);
  assert.ok(CONFIG.users.some((u) => CONFIG.roles[u.role].sees === 'all'));
  assert.ok(CONFIG.users.some((u) => CONFIG.roles[u.role].sees === 'own'));
});

test('a manager sees every booking', () => {
  const m = CONFIG.users.find((u) => CONFIG.roles[u.role].sees === 'all');
  assert.equal(Core.visibleTo(all, m, CONFIG).length, all.length);
});

test('a case handler sees only their own bookings', () => {
  const ada = user('ada');
  const seen = Core.visibleTo(all, ada, CONFIG);
  assert.ok(seen.length > 0 && seen.length < all.length);
  assert.ok(seen.every((b) => b.owner === ada.name));
});

test('nobody signed in sees nothing', () => {
  assert.equal(Core.visibleTo(all, null, CONFIG).length, 0);
});
