// Is the output reasonable given the input? Deadlines in order, real meetings, status matches.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp, TODAY, good } from './load-app.mjs';
const { CONFIG, Core } = loadApp();

test('every sample plan passes the self-check', () => {
  for (const b of CONFIG.sampleBookings) assert.deepEqual([...Core.checkPlan(Core.plan(b, CONFIG, TODAY), b, CONFIG)], [], b.title);
});
test('the Board meets on the Wednesday of the third week, no meetings in breaks', () => {
  const board = Core.committee(CONFIG, 'board');
  for (const d of Core.meetingsBetween(board, '2027-01-01', '2027-12-31', CONFIG)) {
    const day = new Date(d + 'T00:00:00Z');
    assert.equal(day.getUTCDay(), 3); assert.ok(day.getUTCDate() >= 15 && day.getUTCDate() <= 21, d);
  }
  const fdc = Core.committee(CONFIG, 'fdc');
  assert.equal(Core.meetingsBetween(fdc, '2026-12-21', '2027-01-03', CONFIG).length, 0);
});
test('pre-read deadlines are leadDays before each meeting, and the steps go up in order', () => {
  const p = Core.plan(good(), CONFIG, TODAY);
  p.steps.forEach((s, i) => {
    assert.equal(s.deadline, Core.addDays(s.meeting, -Core.committee(CONFIG, s.committee).leadDays));
    if (i) assert.ok(s.meeting > p.steps[i - 1].meeting);
  });
});
test('too late is flagged at the right step, with a proposal for a new date', () => {
  const b = good({ readyFrom: '2027-03-01', neededBy: '2027-03-19' });
  const p = Core.plan(b, CONFIG, TODAY);
  assert.equal(p.status, 'late');
  assert.equal(p.breakAt, 0);
  assert.match(p.message, /FDC/);
  assert.ok(p.proposal && p.proposal.finalMeeting > b.neededBy);
  assert.match(p.proposal.text, /Proposal: book Board/);
});
test('status matches the days to spare', () => {
  for (const b of CONFIG.sampleBookings) {
    const p = Core.plan(b, CONFIG, TODAY);
    if (p.status === 'on-track') assert.ok(p.slackDays >= CONFIG.rules.tightDays);
    if (p.status === 'tight') assert.ok(p.slackDays >= 0 && p.slackDays < CONFIG.rules.tightDays);
  }
});
test('one-touch sort by responsible person', () => {
  const rows = CONFIG.sampleBookings.map((b) => ({ b, p: Core.plan(b, CONFIG, TODAY) }));
  const owners = [...Core.sortRows(rows, 'owner', CONFIG, TODAY)].map((r) => r.b.owner);
  assert.deepEqual(owners, [...owners].sort((a, c) => a.toLowerCase() < c.toLowerCase() ? -1 : 1));
});
