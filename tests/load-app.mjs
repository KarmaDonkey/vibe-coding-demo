// Loads the app's CONFIG, VERSIONS and Core from an HTML file into Node, without a browser.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

export function loadApp(file = '../test/index.html') {
  const html = readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8');
  const ctx = vm.createContext({});
  for (const id of ['config', 'versions', 'core']) {
    const m = html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`));
    if (!m) throw new Error(`No <script id="${id}"> in ${file}`);
    vm.runInContext(m[1], ctx, { filename: `${file}#${id}` });
  }
  return { CONFIG: vm.runInContext('CONFIG', ctx), VERSIONS: vm.runInContext('VERSIONS', ctx), Core: vm.runInContext('Core', ctx), html };
}

// A fixed "today", so the tests give the same answer every day.
export const TODAY = '2026-12-22';

// A booking that is fine on its own; each test changes one thing.
export function good(over = {}) {
  return { id: 'x1', title: 'Liquidity report Q1', owner: 'Ada Lind', route: 'board', type: 'decision', stage: 'draft', readyFrom: '2027-01-04', neededBy: '2027-04-30', note: '', ...over };
}
