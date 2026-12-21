// The team's own rules (role 3 and role 6): summer break, Friday the 13th, due this week, stages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp, TODAY, good } from './load-app.mjs';

const { CONFIG, Core } = loadApp();
const check = (b) => Core.validate(b, CONFIG, [], TODAY);

test('a paper that would need a meeting in the summer break gets a warning', () => {
  const r = check(good({ route: 'gfc', readyFrom: '2027-07-01', neededBy: '2027-09-30' }));
  assert.equal(r.ok, true);
  assert.ok(r.warnings.some((w) => /Summer break/.test(w.message)), JSON.stringify(r.warnings));
});

test('a paper clear of the summer break gets no break warning', () => {
  assert.ok(!check(good()).warnings.some((w) => /break/.test(w.message)));
});

test('Friday the 13th is a warning, not an error', () => {
  const r = check(good({ route: 'fdc', readyFrom: '2027-07-01', neededBy: '2027-08-13' }));
  assert.equal(r.ok, true);
  assert.ok(r.warnings.some((w) => /Friday the 13th/.test(w.message)));
  assert.ok(!check(good({ neededBy: '2027-08-12' })).warnings.some((w) => /Friday/.test(w.message)));
});

test('due this week lists only dates in the next days, soonest first, all real deadlines or meetings', () => {
  const day = '2027-01-11', d = Core.dueSoon(CONFIG.sampleBookings, CONFIG, day, CONFIG.thisWeekDays);
  assert.ok(d.length > 0);
  d.forEach((x, i) => {
    assert.ok(x.date >= day && x.date <= Core.addDays(day, CONFIG.thisWeekDays), x.date);
    if (i) assert.ok(x.date >= d[i - 1].date);
    const s = Core.plan(x.booking, CONFIG, day).steps.find((st) => st.short === x.short);
    assert.equal(x.kind === 'Meeting' ? s.meeting : s.deadline, x.date);
  });
});

test('an unknown stage is refused; every sample booking has a known stage', () => {
  assert.ok(check(good({ stage: 'lost-at-sea' })).errors.some((e) => e.field === 'stage'));
  for (const b of CONFIG.sampleBookings) assert.ok(CONFIG.stages.some((s) => s.id === b.stage), b.title);
});

test('the Lighthouse Fund example goes all the way to the Board in time', () => {
  const b = CONFIG.sampleBookings.find((x) => /Lighthouse/.test(x.title));
  const p = Core.plan(b, CONFIG, TODAY);
  assert.equal(b.route, 'board');
  assert.notEqual(p.status, 'late');
});
