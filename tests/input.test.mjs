// Is the input reasonable? Compared with the limits and rules in CONFIG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp, TODAY, good } from './load-app.mjs';

const { CONFIG, Core } = loadApp();
const check = (b, others = []) => Core.validate(b, CONFIG, others, TODAY);
const fields = (r) => Array.from(r.errors, (e) => e.field);
const warns = (r) => Array.from(r.warnings, (w) => w.message).join(' ');

test('a sensible booking is accepted', () => {
  assert.equal(check(good()).ok, true);
});

test('stop: the title is required and at least 4 characters (role 6)', () => {
  assert.deepEqual(fields(check(good({ title: '' }))), ['title']);
  assert.deepEqual(fields(check(good({ title: 'abc' }))), ['title']);
  assert.equal(check(good({ title: 'abcd' })).ok, true);
  assert.deepEqual(fields(check(good({ title: 'x'.repeat(CONFIG.rules.titleMax + 1) }))), ['title']);
});

test('an owner and a known route are required', () => {
  assert.deepEqual(fields(check(good({ owner: '  ' }))), ['owner']);
  assert.deepEqual(fields(check(good({ route: 'straight-to-the-king' }))), ['route']);
});

test('dates must be real dates', () => {
  assert.deepEqual(fields(check(good({ readyFrom: '2027-02-30' }))), ['readyFrom']);
  assert.deepEqual(fields(check(good({ neededBy: 'soon' }))), ['neededBy']);
});

test('stop: the decision date cannot be before the ready date (role 6)', () => {
  assert.deepEqual(fields(check(good({ readyFrom: '2027-03-01', neededBy: '2027-02-01' }))), ['neededBy']);
});

test('the ready date is at most 30 days back, the decision at most about 18 months ahead (role 4)', () => {
  assert.equal(CONFIG.rules.maxDaysInPast, 30);
  assert.equal(check(good({ readyFrom: Core.addDays(TODAY, -30) })).ok, true);
  assert.deepEqual(fields(check(good({ readyFrom: Core.addDays(TODAY, -31) }))), ['readyFrom']);
  assert.deepEqual(fields(check(good({ neededBy: Core.addDays(TODAY, CONFIG.rules.maxDaysAhead + 1) }))), ['neededBy']);
});

test('the note has a limit', () => {
  assert.deepEqual(fields(check(good({ note: 'x'.repeat(CONFIG.rules.noteMax + 1) }))), ['note']);
});

test('warn: a paper that needs a meeting in the summer break (role 6)', () => {
  assert.match(warns(check(good({ route: 'fdc', readyFrom: '2027-06-28', neededBy: '2027-08-20' }))), /summer break/);
  assert.doesNotMatch(warns(check(good())), /summer break/);
});

test('warn: Friday the 13th on the path (role 6\'s touch)', () => {
  assert.equal(Core.isFriday13('2027-08-13'), true);
  assert.equal(Core.isFriday13('2027-08-12'), false);
  assert.match(warns(check(good({ route: 'fdc', readyFrom: '2027-08-09', neededBy: '2027-08-13' }))), /Friday the 13th/);
  assert.doesNotMatch(warns(check(good())), /Friday the 13th/);
});

test('warn: a duplicate title', () => {
  assert.match(warns(check(good(), [good({ id: 'other' })])), /already has this title/);
});

test('every sample booking is valid, and the lighthouse story is there (role 4)', () => {
  for (const b of CONFIG.sampleBookings) assert.equal(Core.validate(b, CONFIG, [], '2027-01-01').ok, true, b.title);
  assert.ok(CONFIG.sampleBookings.some((b) => /Lighthouse/.test(b.title)));
});
