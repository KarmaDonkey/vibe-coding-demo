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

const link = (over = {}) => ({ label: 'Memo v1', committee: 'fdc', url: 'https://utopia.sharepoint.example/sites/finance/memo-v1.docx', ...over });

test('a booking with a stage and document links is accepted', () => {
  const r = check(good({ stage: 'signoff', docs: [link(), link({ label: 'Memo v2', committee: '' })] }));
  assert.equal(r.ok, true, JSON.stringify(r.errors));
});

test('the stage must be one of the stages', () => {
  assert.deepEqual(fields(check(good({ stage: 'sent-to-the-moon' }))), ['stage']);
});

test('a document link must be a web link that starts with https://', () => {
  for (const url of ['', 'http://utopia.sharepoint.example/memo.docx', 'javascript:alert(1)', 'memo.docx', 'https://no-dot/memo']) {
    assert.ok(fields(check(good({ docs: [link({ url })] }))).includes('docs'), url);
  }
});

test('a document link needs a name of sensible length', () => {
  assert.ok(fields(check(good({ docs: [link({ label: ' ' })] }))).includes('docs'));
  assert.ok(fields(check(good({ docs: [link({ label: 'x'.repeat(CONFIG.rules.docLabelMax + 1) })] }))).includes('docs'));
});

test('a document link can only name a committee on the paper\'s path', () => {
  assert.ok(fields(check(good({ route: 'fdc', docs: [link({ committee: 'board' })] }))).includes('docs'));
});

test('too many links, or too much text in one booking, are refused', () => {
  const many = Array.from({ length: CONFIG.rules.docsMax + 1 }, (_, i) => link({ label: 'Memo v' + i }));
  assert.ok(fields(check(good({ docs: many }))).includes('docs'));
  const url = 'https://utopia.sharepoint.example/' + 'x'.repeat(CONFIG.rules.docUrlMax - 34);
  assert.equal(url.length, CONFIG.rules.docUrlMax);
  const long = Array.from({ length: CONFIG.rules.docsMax }, (_, i) => link({ label: 'Memo v' + i, url }));
  const big = good({ note: 'x'.repeat(CONFIG.rules.noteMax), docs: long });
  assert.ok(JSON.stringify(big).length > CONFIG.rules.recordMax);
  assert.ok(fields(check(big)).includes('docs'));
});

test('every sample booking is valid, with its stage and links', () => {
  for (const b of CONFIG.sampleBookings) {
    assert.ok(CONFIG.stages.some((s) => s.id === Core.stageOf(b, CONFIG)), b.id);
    assert.equal(Core.validate(b, CONFIG, [], TODAY).errors.filter((e) => e.field === 'docs' || e.field === 'stage').length, 0, b.id);
  }
});

test('a personal note needs text or a picture, and stays within its limits', () => {
  const v = (n, existing = []) => Core.validateNote(n, existing, CONFIG);
  assert.equal(v({ text: 'Ask about the hedge ratio' }).ok, true);
  assert.equal(v({ text: '   ' }).ok, false);
  assert.equal(v({ text: '', pic: 'data:image/jpeg;base64,xx' }).ok, true);
  assert.equal(v({ text: 'x'.repeat(CONFIG.rules.noteTextMax + 1) }).ok, false);
  const full = Array.from({ length: CONFIG.rules.notesMax }, () => ({ text: 'n' }));
  assert.equal(v({ text: 'one more' }, full).ok, false);
  const pics = Array.from({ length: CONFIG.rules.notePicsMax }, () => ({ text: '', pic: 'p' }));
  assert.equal(v({ text: '', pic: 'p' }, pics).ok, false);
  assert.equal(v({ text: 'text only is fine' }, pics).ok, true);
});

test('sample notes belong to real demo users and real bookings; every demo text has a link', () => {
  const ids = CONFIG.sampleBookings.map((b) => b.id);
  for (const [user, byBooking] of Object.entries(CONFIG.sampleNotes)) {
    assert.ok(CONFIG.users.some((u) => u.id === user), user);
    for (const bid of Object.keys(byBooking)) assert.ok(ids.includes(bid), bid);
  }
  const urls = CONFIG.sampleBookings.flatMap((b) => (b.docs || []).map((d) => d.url));
  for (const url of Object.keys(CONFIG.demoDocTexts)) assert.ok(urls.includes(url), url);
  for (const url of urls) assert.ok(url.includes(CONFIG.demoLinkHost), url);
});

test('team in charge: must be a unit of the organisation; missing gives a warning', () => {
  const t = (unit) => Core.validate(good({ unit }), CONFIG, [], TODAY);
  assert.ok(t('funding-st').ok);
  assert.ok(t('').ok && t('').warnings.some((w) => w.field === 'unit'));
  assert.ok(t('no-such-team').errors.some((e) => e.field === 'unit'));
});

test('the organisation: one division, five departments of 3 or 4 teams, unique ids, every sample booking has a team', () => {
  const all = Core.units(CONFIG);
  assert.equal(new Set(all.map((u) => u.id)).size, all.length);
  assert.equal(all.filter((u) => u.depth === 0).length, 1);
  const deps = CONFIG.org.children;
  assert.equal(deps.length, 5);
  for (const d of deps) assert.ok(d.children.length >= 3 && d.children.length <= 4, d.name);
  for (const b of CONFIG.sampleBookings) assert.ok(Core.unit(CONFIG, b.unit), b.id + ' has a team');
  for (const u of CONFIG.users) assert.ok(Core.unit(CONFIG, u.unit), u.id + ' belongs to a unit');
});

test('topics: from the list, at most topicsMax; every sample booking has at least one', () => {
  const t = (topics) => Core.validate(good({ topics }), CONFIG, [], TODAY);
  assert.ok(t(['liquidity', 'risk']).ok);
  assert.ok(t([]).ok);
  assert.ok(t(['no-such-topic']).errors.some((e) => e.field === 'topics'));
  assert.ok(t(CONFIG.topics.slice(0, CONFIG.rules.topicsMax + 1).map((x) => x.id)).errors.some((e) => e.field === 'topics'));
  assert.ok(t(CONFIG.topics.slice(0, CONFIG.rules.topicsMax).map((x) => x.id)).ok);
  for (const b of CONFIG.sampleBookings) assert.ok(b.topics.length >= 1 && Core.validate(b, CONFIG, [], TODAY).errors.every((e) => e.field !== 'topics'), b.id);
});

test('required fields: each one stops saving when empty; the optional ones do not', () => {
  assert.deepEqual([...CONFIG.requiredFields], ['title', 'owner', 'route', 'readyFrom', 'neededBy']);
  for (const f of CONFIG.requiredFields) {
    const b = good({ [f]: '' });
    assert.ok(!check(b).ok, f + ' empty must stop saving');
    assert.deepEqual([...Core.missingRequired(b, CONFIG)], [f]);
  }
  const optional = good({ note: '', unit: '', topics: [], docs: [] });
  assert.ok(check(optional).ok, 'note, team, topics and documents are optional');
  assert.deepEqual([...Core.missingRequired(optional, CONFIG)], []);
});
