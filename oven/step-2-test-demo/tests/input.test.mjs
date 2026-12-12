// Is the input reasonable? Compared with the limits and rules in CONFIG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp, TODAY, good } from './load-app.mjs';

const { CONFIG, Core } = loadApp();
const check = (b, others = []) => Core.validate(b, CONFIG, others, TODAY);
const fields = (r) => Array.from(r.errors, (e) => e.field);

test('a sensible booking is accepted', () => {
  const r = check(good());
  assert.equal(r.ok, true, JSON.stringify(r.errors));
});

test('the title is required and has a sensible length', () => {
  assert.deepEqual(fields(check(good({ title: '' }))), ['title']);
  assert.deepEqual(fields(check(good({ title: 'ab' }))), ['title']);
  assert.deepEqual(fields(check(good({ title: 'x'.repeat(CONFIG.rules.titleMax + 1) }))), ['title']);
  assert.equal(check(good({ title: 'x'.repeat(CONFIG.rules.titleMax) })).ok, true);
});

test('an owner is required', () => {
  assert.deepEqual(fields(check(good({ owner: '   ' }))), ['owner']);
});

test('the route must be one of the committee paths', () => {
  assert.deepEqual(fields(check(good({ route: 'straight-to-the-king' }))), ['route']);
});

test('dates must be real dates', () => {
  assert.ok(fields(check(good({ readyFrom: '2027-02-30' }))).includes('readyFrom'));
  assert.ok(fields(check(good({ neededBy: 'next Tuesday' }))).includes('neededBy'));
});

test('the decision cannot be needed before the paper is ready', () => {
  assert.ok(fields(check(good({ readyFrom: '2027-03-01', neededBy: '2027-02-01' }))).includes('neededBy'));
});

test('a ready date far in the past is refused, a recent one is fine', () => {
  assert.ok(fields(check(good({ readyFrom: '2026-10-01' }))).includes('readyFrom'));
  assert.equal(check(good({ readyFrom: '2026-12-01' })).ok, true);
});

test('a date far beyond the committee calendar is refused', () => {
  assert.ok(fields(check(good({ neededBy: '2029-01-01' }))).includes('neededBy'));
});

test('the note has a maximum length', () => {
  assert.deepEqual(fields(check(good({ note: 'x'.repeat(CONFIG.rules.noteMax + 1) }))), ['note']);
});

test('a duplicate title is a warning, not an error', () => {
  const r = check(good({ id: 'new' }), [good({ id: 'old', title: 'LIQUIDITY report q1' })]);
  assert.equal(r.ok, true);
  assert.ok(r.warnings.some((w) => w.field === 'title'));
});

test('a booking that will be too late can be saved, with a warning that says why', () => {
  const r = check(good({ route: 'board', readyFrom: '2027-01-04', neededBy: '2027-02-15' }));
  assert.equal(r.ok, true);
  assert.ok(r.warnings.some((w) => /Too late/.test(w.message)));
});

test('the sample bookings are all valid input', () => {
  for (const b of CONFIG.sampleBookings) {
    const r = check(b, CONFIG.sampleBookings);
    assert.equal(r.ok, true, `${b.title}: ${JSON.stringify(r.errors)}`);
  }
});
