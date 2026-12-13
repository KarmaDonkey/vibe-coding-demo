// Is the output reasonable, given the input?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp, TODAY, good } from './load-app.mjs';

const { CONFIG, Core } = loadApp();
const plan = (b) => Core.plan(b, CONFIG, TODAY);

test('every sample plan passes the output checks', () => {
  for (const b of CONFIG.sampleBookings) {
    assert.deepEqual([...Core.checkPlan(plan(b), b, CONFIG)], [], b.title);
  }
});

test('the default cadence: weekly on Wednesday, Tuesday and Monday, the Board monthly in week 3', () => {
  const day = (d) => new Date(d + 'T00:00:00Z').getUTCDay();
  const [fdc, gfc, exco, board] = ['fdc', 'gfc', 'exco', 'board'].map((id) => Core.committee(CONFIG, id));
  const span = (c) => Core.meetingsBetween(c, '2027-01-04', '2027-06-30', CONFIG);
  for (const [c, wd] of [[fdc, 3], [gfc, 2], [exco, 1]]) {
    const ms = span(c);
    assert.ok(ms.every((m) => day(m) === wd), c.short);
    ms.forEach((m, i) => { if (i) assert.equal(Core.daysBetween(ms[i - 1], m), 7, `${c.short} weekly`); });
    assert.equal(c.leadDays, 3);
  }
  const bm = span(board);
  assert.equal(bm.length, 6, 'one Board meeting a month');
  assert.ok(bm.every((m) => day(m) === 3 && +m.slice(8) >= 15 && +m.slice(8) <= 21), bm.join(' '));
  assert.equal(board.leadDays, 7);
});

test('no meetings during the breaks', () => {
  for (const c of CONFIG.committees) {
    for (const b of CONFIG.breaks) assert.deepEqual([...Core.meetingsBetween(c, b.from, b.to, CONFIG)], [], `${c.short} in ${b.name}`);
  }
});

test('a committee can have its own list of dates instead of a cadence', () => {
  const c = { id: 'x', short: 'X', leadDays: 3, meetings: ['2027-02-01', '2027-03-01', '2026-12-28'] };
  assert.deepEqual([...Core.meetingsBetween(c, '2026-12-01', '2027-12-31', CONFIG)], ['2027-02-01', '2027-03-01']);
});

test('each paper deadline is lead days before its meeting, and steps come in order', () => {
  const p = plan(good({ route: 'board' }));
  let prev = null;
  for (const s of p.steps) {
    const c = Core.committee(CONFIG, s.committee);
    assert.equal(Core.daysBetween(s.deadline, s.meeting), c.leadDays);
    assert.equal(Core.meetingsBetween(c, s.meeting, s.meeting, CONFIG).length, 1, `${s.short} meets on ${s.meeting}`);
    if (prev) {
      assert.ok(s.meeting > prev.meeting);
      assert.ok(Core.daysBetween(prev.meeting, s.deadline) >= Core.reviseFor(c, CONFIG));
    }
    prev = s;
  }
});

test('the plan takes the earliest meeting the paper can make', () => {
  // Ready Monday 11 Jan: the FDC meeting on Wednesday 13 Jan needs the pre-read by 10 Jan, so 20 Jan.
  const p = plan(good({ route: 'fdc', readyFrom: '2027-01-11', neededBy: '2027-02-28' }));
  assert.equal(p.steps[0].meeting, '2027-01-20');
  // Ready Sunday 10 Jan: just in time for 13 Jan.
  assert.equal(plan(good({ route: 'fdc', readyFrom: '2027-01-10', neededBy: '2027-02-28' })).steps[0].meeting, '2027-01-13');
});

test('all the way to the Board: one week per level, then the next Board meeting', () => {
  const p = plan(good({ route: 'board', readyFrom: '2027-01-10', neededBy: '2027-03-31' }));
  assert.deepEqual(Array.from(p.steps, (s) => s.meeting), ['2027-01-13', '2027-01-19', '2027-01-25', '2027-02-17']);
});

test('a paper ready in the past is planned from today, not from the past', () => {
  const p = plan(good({ readyFrom: '2026-11-20' }));
  assert.ok(p.start === TODAY && p.steps[0].deadline >= TODAY);
});

test('status follows the days to spare: on track, tight, too late', () => {
  const base = { route: 'fdc', readyFrom: '2027-01-10' };  // reaches FDC on 13 Jan
  assert.equal(plan(good({ ...base, neededBy: '2027-01-31' })).status, 'on-track');
  assert.equal(plan(good({ ...base, neededBy: '2027-01-15' })).status, 'tight');
  assert.equal(plan(good({ ...base, neededBy: '2027-01-13' })).status, 'tight');
  assert.equal(plan(good({ ...base, neededBy: '2027-01-12' })).status, 'late');
});

test('a late booking says at which step it breaks', () => {
  for (const b of [...CONFIG.sampleBookings, good({ route: 'board', readyFrom: '2027-01-10', neededBy: '2027-02-10' })]) {
    const p = plan(b);
    if (p.status !== 'late') continue;
    const k = p.breakAt;
    assert.ok(k !== null, b.title);
    p.steps.slice(0, k).forEach((s) => assert.ok(s.ok, `${b.title}: ${s.short} before the break is fine`));
    assert.equal(p.steps[k].ok, false);
    assert.ok(p.message.includes(p.steps[k].short), p.message);
  }
});

test('the Board misses its meeting when the paper comes too late in the month', () => {
  // Ready 1 Feb: too late for FDC on 3 Feb (pre-read 31 Jan), so FDC 10 Feb, GFC 16 Feb, ExCo 22 Feb.
  // That misses the Board pre-read deadline (10 Feb for 17 Feb), so the Board takes it on 17 March.
  const p = plan(good({ route: 'board', readyFrom: '2027-02-01', neededBy: '2027-03-31' }));
  assert.equal(p.steps[2].meeting, '2027-02-22');
  assert.equal(p.steps[3].meeting, '2027-03-17');
});

test('a booking on track has no broken step and every step is in time', () => {
  const p = plan(good());
  assert.notEqual(p.status, 'late');
  assert.equal(p.breakAt, null);
  assert.ok(p.steps.every((s) => s.ok));
  assert.ok(p.finalMeeting <= good().neededBy);
});

test('the latest submit date is never after the earliest deadline when on track', () => {
  for (const b of CONFIG.sampleBookings) {
    const p = plan(b);
    if (p.status !== 'late') assert.ok(p.steps[0].deadline <= p.latestSubmit, b.title);
  }
});

test('the overview counts add up to the number of bookings', () => {
  const s = Core.summary(CONFIG.sampleBookings, CONFIG, TODAY);
  assert.equal(s.counts['on-track'] + s.counts.tight + s.counts.late + s.counts.done, CONFIG.sampleBookings.length);
  s.upcoming.forEach((u, i) => { if (i) assert.ok(u.meeting >= s.upcoming[i - 1].meeting); });
});

test('the self-check finds no problems in the sample data', () => {
  assert.deepEqual([...Core.selfCheck(CONFIG.sampleBookings, CONFIG, TODAY).problems], []);
});

test('the Board needs 7 days of revision after the Executive Committee, the other levels 3', () => {
  const board = Core.committee(CONFIG, 'board'), gfc = Core.committee(CONFIG, 'gfc');
  assert.equal(Core.reviseFor(board, CONFIG), 7);
  assert.equal(Core.reviseFor(gfc, CONFIG), CONFIG.rules.reviseDays);
  // ExCo on Monday 8 Feb 2027: + 7 days = 15 Feb, after the Board's pre-read deadline of 10 Feb
  // (meeting 17 Feb), so the paper goes to the Board in March.
  const f = Core.forward(CONFIG, ['exco', 'board'], '2027-02-02');
  assert.equal(f[0].meeting, '2027-02-08');
  assert.equal(f[1].meeting, '2027-03-17');
});

test('a paper that is not released gets a warning when its first pre-read is close', async () => {
  const { loadApp, TODAY, good } = await import('./load-app.mjs');
  const { CONFIG, Core } = loadApp();
  // "Today" is chosen so the first FDC pre-read is due in 2 days.
  const b = good({ readyFrom: '2027-01-11', neededBy: '2027-04-30', route: 'fdc' });
  const deadline = Core.plan(b, CONFIG, '2027-01-11').steps[0].deadline;
  const today = Core.addDays(deadline, -2);
  const warns = (stage, t) => Core.validate({ ...b, readyFrom: today, stage }, CONFIG, [], t).warnings.filter((w) => w.field === 'stage');
  assert.equal(warns('draft', today).length, 1);
  assert.equal(warns('signoff', today).length, 1);
  assert.equal(warns('released', today).length, 0);
});

test('"coming up" lists only papers not released, at the chosen committees, soonest first', async () => {
  const { loadApp, TODAY } = await import('./load-app.mjs');
  const { CONFIG, Core } = loadApp();
  const list = Core.incoming(CONFIG.sampleBookings, CONFIG, TODAY, ['exco', 'board']);
  assert.ok(list.length > 0);
  for (const x of list) {
    assert.notEqual(x.stage, 'released');
    assert.ok(['exco', 'board'].includes(x.step.committee));
  }
  for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].step.meeting <= list[i].step.meeting);
  assert.equal(Core.stageOf({}, CONFIG), CONFIG.stages[0].id);
});

test('exporting notes: a meeting shows the notes from that meeting; a paper shows every version and every note', async () => {
  const { loadApp, TODAY } = await import('./load-app.mjs');
  const { CONFIG, Core } = loadApp();
  const groups = Core.meetingsWithPapers(CONFIG.sampleBookings, CONFIG, TODAY);
  for (let i = 1; i < groups.length; i++) assert.ok(groups[i - 1].meeting <= groups[i].meeting);
  const fdc = groups.find((g) => g.committee === 'fdc' && g.items.some((x) => x.booking.id === 's2'));
  const gfc = groups.find((g) => g.committee === 'gfc' && g.items.some((x) => x.booking.id === 's2'));
  const notes = { s2: [
    { meeting: fdc.key, at: '2027-01-10T09:00', text: 'Ask about the hedge ratio', doc: 'FX hedging policy v1' },
    { meeting: gfc.key, at: '2027-01-20T09:00', text: 'GFC wants a summary table' }] };
  const m = Core.notesDocument({ meetings: [fdc.key] }, CONFIG.sampleBookings, notes, CONFIG, TODAY, 'Dev Raman', TODAY);
  const mt = JSON.stringify(m.blocks);
  assert.ok(mt.includes('Ask about the hedge ratio'));
  assert.ok(!mt.includes('GFC wants a summary table'), 'a meeting shows only the notes from that meeting');
  const p = Core.notesDocument({ papers: ['s2'] }, CONFIG.sampleBookings, notes, CONFIG, TODAY, 'Dev Raman', TODAY);
  const pt = JSON.stringify(p.blocks);
  assert.ok(p.blocks.some((b) => b.h1 === 'Papers, from start to finish'));
  assert.ok(pt.includes('Ask about the hedge ratio') && pt.includes('GFC wants a summary table'), 'a paper shows every note');
  assert.ok(pt.indexOf('Ask about the hedge ratio') < pt.indexOf('GFC wants a summary table'), 'meeting by meeting, in order');
  for (const d of CONFIG.sampleBookings.find((b) => b.id === 's2').docs) assert.ok(pt.includes(d.url), 'every version');
  assert.ok(p.title.includes(CONFIG.sampleBookings.find((b) => b.id === 's2').title));
  assert.equal(Core.notesDocument({ meetings: [gfc.key], onlyWithNotes: true }, CONFIG.sampleBookings, notes, CONFIG, TODAY, 'Dev Raman', TODAY).papers, 1);
  assert.equal(Core.notesDocument({ papers: ['s3'], onlyWithNotes: true }, CONFIG.sampleBookings, notes, CONFIG, TODAY, 'Dev Raman', TODAY).papers, 0);
});

test('notes: every sample note belongs to a meeting on its paper\'s path', async () => {
  const { loadApp, TODAY } = await import('./load-app.mjs');
  const { CONFIG, Core } = loadApp();
  for (const [user, byB] of Object.entries(CONFIG.sampleNotes)) for (const [id, list] of Object.entries(byB)) {
    const p = Core.plan(CONFIG.sampleBookings.find((b) => b.id === id), CONFIG, TODAY);
    const keys = p.steps.filter((s) => s.meeting).map((s) => Core.meetingKey(s.committee, s.meeting));
    for (const n of list) assert.ok(keys.includes(n.meeting), user + ' ' + id + ' ' + n.meeting);
  }
  assert.ok(Core.validateNote({ text: 'x', meeting: 'nope|2027-01-01' }, [], CONFIG).errors.length);
});

test('history: a released paper keeps its past meetings; one not released is planned from today', () => {
  const b = { id: 'x', title: 'Budget check', owner: 'Ben Okafor', route: 'board', readyFrom: '2026-10-12', neededBy: '2026-11-30' };
  const done = Core.plan({ ...b, stage: 'released' }, CONFIG, TODAY);
  assert.equal(done.status, 'done');
  assert.ok(done.steps.every((s) => s.held && s.meeting < TODAY));
  assert.equal(done.steps[3].meeting, '2026-11-18');
  assert.deepEqual([...Core.checkPlan(done, b, CONFIG)], []);
  const draft = Core.plan({ ...b, stage: 'draft' }, CONFIG, TODAY);
  assert.ok(draft.steps.every((s) => !s.held && (!s.meeting || s.meeting >= TODAY)));
  assert.equal(draft.status, 'late');
});

test('history: a paper part of the way up has its past steps held and the rest ahead', () => {
  const p = Core.plan({ id: 'y', title: 'Mandate', owner: 'Ada Lind', route: 'exco', readyFrom: '2026-11-30', neededBy: '2027-01-15', stage: 'released' }, CONFIG, TODAY);
  assert.deepEqual([...p.steps.map((s) => s.held)], [true, false, false]);
  assert.notEqual(p.status, 'done');
  assert.equal(p.steps[2].meeting, '2027-01-04', 'ExCo after the Christmas break');
});

test('history: a released paper may be logged with an old ready date, a draft may not', () => {
  const old = { readyFrom: '2026-10-12', neededBy: '2026-11-30', route: 'board' };
  assert.ok(Core.validate({ ...good(old), stage: 'released' }, CONFIG, [], TODAY).ok);
  assert.ok(Core.validate({ ...good(old), stage: 'draft' }, CONFIG, [], TODAY).errors.some((e) => e.field === 'readyFrom'));
});

test('history: the sample data has papers done, and notes from past meetings', () => {
  const s = Core.summary(CONFIG.sampleBookings, CONFIG, TODAY);
  assert.ok(s.counts.done >= 3);
  const past = Object.values(CONFIG.sampleNotes).flatMap((byB) => Object.values(byB).flat()).filter((n) => n.at && n.at < TODAY);
  assert.ok(past.length >= 4);
});

test('Copy for OneNote: the same notes as formatted HTML and as plain text', async () => {
  const { loadApp, TODAY } = await import('./load-app.mjs');
  const { CONFIG, Core } = loadApp();
  const notes = { s2: [{ meeting: 'gfc|2027-01-26', at: '2027-01-20T09:00', text: 'Bring <the> table & chart' }, { meeting: 'gfc|2027-01-26', at: '2027-01-20T09:05', pic: 'data:image/jpeg;base64,AAAA' }] };
  const d = Core.notesDocument({ papers: ['s2'] }, CONFIG.sampleBookings, notes, CONFIG, TODAY, 'Dev Raman', TODAY);
  const html = Core.notesHtml(d, '#123456');
  assert.ok(html.includes('Bring &lt;the&gt; table &amp; chart'), 'note text is escaped');
  assert.ok(!/class=/.test(html), 'inline styles only: OneNote drops classes');
  assert.ok(html.includes('<img src="data:image/jpeg;base64,AAAA"'), 'the picture is in the page');
  for (const doc of CONFIG.sampleBookings.find((b) => b.id === 's2').docs) assert.ok(html.includes('href="' + doc.url + '"'), 'every version is a link');
  assert.equal((html.match(/<ul>/g) || []).length, (html.match(/<\/ul>/g) || []).length);
  const text = Core.notesText(d);
  assert.ok(text.startsWith(d.title) && text.includes('Bring <the> table & chart') && text.includes('[picture]'));
});

test('teams: a unit sees its own deliveries, and with the teams below also theirs; ongoing and done kept apart', async () => {
  const { loadApp, TODAY } = await import('./load-app.mjs');
  const { CONFIG, Core } = loadApp();
  const B = CONFIG.sampleBookings;
  assert.equal(Core.unitLabel(CONFIG, 'funding-st'), 'Funding › Short-term desk');
  assert.deepEqual([...Core.unitPath(CONFIG, 'funding-st').map((u) => u.id)], ['fin', 'funding', 'funding-st']);
  const desk = Core.byUnit(B, CONFIG, TODAY, 'funding-st', true);
  assert.ok(desk.ongoing.every((x) => x.booking.unit === 'funding-st'));
  const own = Core.byUnit(B, CONFIG, TODAY, 'funding', false), all = Core.byUnit(B, CONFIG, TODAY, 'funding', true);
  assert.ok(all.ongoing.length + all.done.length > own.ongoing.length + own.done.length);
  for (const x of all.ongoing.concat(all.done)) assert.ok(Core.unitsUnder(CONFIG, 'funding').includes(x.booking.unit));
  assert.ok(all.done.every((x) => x.plan.status === 'done') && all.ongoing.every((x) => x.plan.status !== 'done'));
  assert.ok(all.done.length >= 1, 'Funding has history');
  const c = Core.unitCounts(B, CONFIG, TODAY);
  assert.equal(c.fin.ongoing + c.fin.done, B.length, 'the division sees everything');
  assert.equal(c.funding.ongoing + c.funding.done, ['funding', ...CONFIG.org.children[0].children.map((t) => t.id)].reduce((n, id) => n + B.filter((b) => b.unit === id).length, 0));
});

test('browse by committee: every paper appears at each committee on its path, coming up or been there', async () => {
  const { loadApp, TODAY } = await import('./load-app.mjs');
  const { CONFIG, Core } = loadApp();
  const B = CONFIG.sampleBookings, g = Core.browse(B, CONFIG, TODAY, 'committee');
  assert.deepEqual([...g.map((x) => x.key)], [...CONFIG.committees.map((c) => c.id)]);
  const steps = B.flatMap((b) => Core.plan(b, CONFIG, TODAY).steps.filter((s) => s.meeting));
  assert.equal(g.reduce((n, x) => n + x.ongoing.length + x.done.length, 0), steps.length);
  for (const x of g) {
    assert.ok(x.ongoing.every((i) => i.date >= TODAY) && x.done.every((i) => i.date < TODAY));
    for (let i = 1; i < x.ongoing.length; i++) assert.ok(x.ongoing[i - 1].date <= x.ongoing[i].date, 'coming up: soonest first');
  }
  assert.ok(g.find((x) => x.key === 'board').done.length >= 1, 'the Board has history');
});

test('browse by month and topic: every booking counted once per month, once per topic', async () => {
  const { loadApp, TODAY } = await import('./load-app.mjs');
  const { CONFIG, Core } = loadApp();
  const B = CONFIG.sampleBookings;
  const m = Core.browse(B, CONFIG, TODAY, 'month');
  assert.equal(m.reduce((n, x) => n + x.ongoing.length + x.done.length, 0), B.length);
  for (let i = 1; i < m.length; i++) assert.ok(m[i - 1].key < m[i].key, 'months in order');
  for (const x of m) for (const i of x.ongoing.concat(x.done)) assert.equal(String(i.plan.finalMeeting || i.booking.neededBy).slice(0, 7), x.key);
  assert.ok(m.some((x) => x.key < TODAY.slice(0, 7) && x.done.length), 'earlier months hold the history');
  const t = Core.browse(B, CONFIG, TODAY, 'topic');
  assert.equal(t.reduce((n, x) => n + x.ongoing.length + x.done.length, 0), B.reduce((n, b) => n + b.topics.length, 0));
  for (const x of t) for (const i of x.done) assert.equal(i.plan.status, 'done');
});
