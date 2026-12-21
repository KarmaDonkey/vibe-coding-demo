// The documents: every one the app lists exists, has content, and turns into PDF blocks cleanly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { loadApp } from './load-app.mjs';

const { CONFIG } = loadApp();
const ctx = vm.createContext({ window: {} });
vm.runInContext(readFileSync(fileURLToPath(new URL('../kit/pdf.js', import.meta.url)), 'utf8'), ctx);
const KitPdf = vm.runInContext('window.KitPdf', ctx);
const docs = CONFIG.documents || [];

test('the app lists the five documents', () => {
  assert.equal(docs.length, 5);
});

test('the EUC record says where every answer comes from, and fills most of them from the app', () => {
  const md = readFileSync(new URL('../test/docs/euc-record.md', import.meta.url), 'utf8');
  const rows = KitPdf.parse(md).filter((b) => b.type === 'table' && b.rows[0][2] === 'Filled from').flatMap((b) => b.rows.slice(1));
  assert.ok(rows.length >= 20, 'a full record');
  const sources = ['App settings', 'App code', 'Tests', 'Version history', 'Owner to confirm'];
  for (const r of rows) assert.ok(sources.includes(r[2]), r[0] + ': ' + r[2]);
  const auto = rows.filter((r) => r[2] !== 'Owner to confirm').length;
  assert.ok(auto / rows.length >= 0.8, 'at least 80% filled automatically');
  assert.match(md, new RegExp(auto + ' of ' + rows.length), 'the summary count matches the fields');
});

for (const d of docs) {
  test(`${d.title}: exists, has a title and sections, and converts to PDF blocks`, () => {
    const url = new URL(`../test/docs/${d.file}`, import.meta.url);
    assert.ok(existsSync(url), d.file);
    const md = readFileSync(url, 'utf8');
    const blocks = KitPdf.parse(md);
    assert.equal(blocks[0].type, 'h1');
    assert.ok(blocks.filter((b) => b.type === 'h2').length >= 3, 'at least three sections');
    assert.ok(md.length > 1000, 'has real content');
    assert.match(md, /made up/i, 'says that the data is made up');
  });
}

test('numbered lists keep counting when an item wraps onto the next line', () => {
  const b = KitPdf.parse('1. One\n   more\n2. Two');
  assert.equal(b.length, 1);
  assert.deepEqual([...b[0].items], ['One more', 'Two']);
});

test('a diagram block becomes boxes in rows and arrows between them', () => {
  const b = KitPdf.parse('```diagram\nrow: *The app | one web page ; GitHub | the code\narrow: GitHub -> The app : publishes\ncaption: Made up\n```');
  assert.equal(b.length, 1);
  assert.equal(b[0].type, 'diagram');
  assert.equal(b[0].rows[0].length, 2);
  assert.ok(b[0].rows[0][0].hot);
  assert.equal(b[0].arrows[0].label, 'publishes');
  const names = b[0].rows.flat().map((x) => x.title);
  assert.ok(names.includes(b[0].arrows[0].from) && names.includes(b[0].arrows[0].to));
});

test('a box title with a colon still joins its arrow; the label comes after a spaced colon', () => {
  const b = KitPdf.parse('```diagram\nrow: Tests | x\nrow: Dates: low | y\narrow: Tests -> Dates: low : leaves\n```');
  assert.equal(b[0].arrows[0].to, 'Dates: low');
  assert.equal(b[0].arrows[0].label, 'leaves');
});
