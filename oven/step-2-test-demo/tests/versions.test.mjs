// Version history: newest first, and the main version only ever shows a released version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp } from './load-app.mjs';

const parts = (v) => { const m = v.match(/^(\d+)\.(\d+)(?:-test\.(\d+))?$/); return [+m[1], +m[2], m[3] ? +m[3] : Infinity]; };
const newer = (a, b) => { const [x, y] = [parts(a), parts(b)]; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

test('test version: entries are newest first, with a date and notes', () => {
  const { VERSIONS } = loadApp();
  VERSIONS.forEach((v, i) => {
    assert.match(v.version, /^\d+\.\d+(-test\.\d+)?$/);
    assert.match(v.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(v.notes.length > 0, v.version);
    if (i) assert.ok(newer(VERSIONS[i - 1].version, v.version), `${VERSIONS[i - 1].version} before ${v.version}`);
  });
});

test('main version: the newest entry is a released version, never a test version', () => {
  const { VERSIONS } = loadApp('../index.html');
  assert.doesNotMatch(VERSIONS[0].version, /-test/);
});

test('the main version loads the kit from kit/, the test version from ../kit/', () => {
  assert.match(loadApp('../index.html').html, /src="kit\/core\.js"/);
  assert.match(loadApp().html, /src="\.\.\/kit\/core\.js"/);
});

test('no keys or secrets in the app files', () => {
  for (const f of ['../index.html', '../test/index.html']) {
    assert.doesNotMatch(loadApp(f).html, /sk-ant-[A-Za-z0-9_-]{10,}/, f);
  }
});
