// Is the input reasonable? Compared with the limits and rules in CONFIG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp, TODAY, good } from './load-app.mjs';
const { CONFIG, Core } = loadApp();
const errs = (b) => [...Core.validate(b, CONFIG, [], TODAY).errors.map((e) => e.field)];
const warns = (b) => Core.validate(b, CONFIG, [], TODAY).warnings.map((e) => e.message).join(' ');

test('a good booking passes', () => assert.deepEqual(errs(good()), []));
test('title length is checked', () => {
  assert.ok(errs(good({ title: 'abc' })).includes('title'));
  assert.ok(errs(good({ title: 'x'.repeat(CONFIG.rules.titleMax + 1) })).includes('title'));
});
test('owner, route and type are required', () => {
  assert.ok(errs(good({ owner: ' ' })).includes('owner'));
  assert.ok(errs(good({ route: 'nope' })).includes('route'));
  assert.ok(errs(good({ type: 'gossip' })).includes('type'));
});
test('stop: the decision cannot be needed before the paper is ready', () => {
  assert.ok(errs(good({ readyFrom: '2027-02-01', neededBy: '2027-01-15' })).includes('neededBy'));
});
test('stop: ready date at most 30 days back', () => {
  assert.ok(errs(good({ readyFrom: Core.addDays(TODAY, -(CONFIG.rules.maxDaysInPast + 1)) })).includes('readyFrom'));
  assert.deepEqual(errs(good({ readyFrom: Core.addDays(TODAY, -CONFIG.rules.maxDaysInPast) })), []);
});
test('not a real date is refused', () => assert.ok(errs(good({ neededBy: '2027-02-30' })).includes('neededBy')));
test('stop: more than 4 spelling errors; up to 4 is a warning', () => {
  assert.ok(errs(good({ note: 'teh comittee will recieve wich seperate' })).includes('note'));
  assert.deepEqual(errs(good({ note: 'teh comittee will recieve' })), []);
  assert.match(warns(good({ note: 'teh comittee will recieve' })), /Check the spelling/);
});
test('warn: tight when fewer than 7 days to spare', () => {
  assert.match(warns(good({ route: 'fdc', readyFrom: '2027-01-04', neededBy: '2027-01-15' })), /Tight/);
});
test('warn: a paper that needs a meeting in the summer break', () => {
  assert.match(warns(good({ route: 'gfc', readyFrom: '2027-07-01', neededBy: '2027-09-30' })), /Summer break/);
});
test('warn: a meeting on a big sports day', () => {
  assert.match(warns(good({ route: 'board', readyFrom: '2027-01-25', neededBy: '2027-03-31' })), /Lighthouse Cup final/);
});
test('every sample booking is valid input', () => {
  for (const b of CONFIG.sampleBookings) assert.deepEqual([...Core.validate(b, CONFIG, [], TODAY).errors], [], b.title);
});
