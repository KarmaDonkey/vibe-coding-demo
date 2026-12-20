// Is the output reasonable given the input? Deadlines, meetings, status and "too late".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp, TODAY, good } from './load-app.mjs';

const { CONFIG, Core } = loadApp();
const plan = (b, t = TODAY) => Core.plan(b, CONFIG, t);
const C = (id) => Core.committee(CONFIG, id);

test('meetings follow the cadence and skip the breaks', () => {
  for (const d of Core.meetingsBetween(C('fdc'), '2027-01-01', '2027-03-31', CONFIG)) assert.equal(new Date(d + 'T00:00:00Z').getUTCDay(), 3);
  for (const d of Core.meetingsBetween(C('board'), '2027-01-01', '2027-12-31', CONFIG)) {
    const x = new Date(d + 'T00:00:00Z'); assert.equal(x.getUTCDay(), 3); assert.ok(x.getUTCDate() >= 15 && x.getUTCDate() <= 21, d);
  }
  assert.equal(Core.meetingsBetween(C('exco'), '2026-12-21', '2027-01-03', CONFIG).length, 0);
  assert.equal(Core.meetingsBetween(C('fdc'), '2027-07-05', '2027-08-08', CONFIG).length, 0);
});

test('every sample plan passes the output checks', () => {
  for (const b of CONFIG.sampleBookings) assert.deepEqual([...Core.checkPlan(plan(b), b, CONFIG)], [], b.title);
});

test('each deadline is lead days before a real meeting, and steps come in order with time to revise', () => {
  const p = plan(good());
  assert.equal(p.steps.length, 4);
  p.steps.forEach((s, i) => {
    assert.equal(s.deadline, Core.addDays(s.meeting, -C(s.committee).leadDays));
    if (i) assert.ok(s.deadline >= Core.addDays(p.steps[i - 1].meeting, C(s.committee).reviseDays ?? CONFIG.rules.reviseDays));
  });
});

test('the status matches the days to spare', () => {
  for (const b of CONFIG.sampleBookings) {
    const p = plan(b);
    if (p.status === 'on-track') assert.ok(p.slackDays >= CONFIG.rules.tightDays);
    if (p.status === 'tight') assert.ok(p.slackDays >= 0 && p.slackDays < CONFIG.rules.tightDays);
  }
});

test('too late is flagged, and the app says at which step', () => {
  const p = plan(good({ readyFrom: '2027-01-11', neededBy: '2027-01-25' }));
  assert.equal(p.status, 'late');
  assert.match(p.message, /Too late/);
  assert.match(p.message, /FDC|GFC|ExCo|Board/);
});

test('due this week: only pre-reads and meetings within the next 7 days, soonest first (role 3\'s touch)', () => {
  const t = '2027-01-11', due = Core.dueSoon(CONFIG.sampleBookings, CONFIG, t);
  assert.ok(due.length > 0);
  for (const d of due) assert.ok(d.date >= t && d.date <= Core.addDays(t, 6), d.date);
  for (let i = 1; i < due.length; i++) assert.ok(due[i - 1].date <= due[i].date);
});

test('the overview counts add up to the number of bookings', () => {
  const s = Core.summary(CONFIG.sampleBookings, CONFIG, TODAY);
  assert.equal(s.counts['on-track'] + s.counts.tight + s.counts.late, CONFIG.sampleBookings.length);
});

test('users: a case handler and a manager (role 7), with the quirky user', () => {
  assert.ok(CONFIG.users.some((u) => u.name === 'Ada Lind' && u.role === 'case handler'));
  assert.ok(CONFIG.users.some((u) => u.name === 'Dev Raman' && u.role === 'manager'));
  assert.ok(CONFIG.users.some((u) => u.quirk));
});
