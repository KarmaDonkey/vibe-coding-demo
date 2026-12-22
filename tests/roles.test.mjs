// Users and roles: case handler sees less, manager and super user see everything.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp } from './load-app.mjs';
const { CONFIG } = loadApp();
test('Ada is a case handler, Dev a manager, Lord Deadline the super user', () => {
  const r = Object.fromEntries(CONFIG.users.map((u) => [u.name, u.role]));
  assert.equal(r['Ada Lind'], 'case'); assert.equal(r['Dev Raman'], 'manager'); assert.equal(r['Lord Deadline'], 'super');
  assert.equal(CONFIG.roles.case.seesAll, false); assert.equal(CONFIG.roles.manager.seesAll, true);
});
test('every role can open the documents (no role filter)', () => {
  for (const d of CONFIG.documents) assert.equal(d.roles, undefined, d.title);
});
