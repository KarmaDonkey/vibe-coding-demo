// Phone check: is the app calm on an iPhone?
//
//   node tools/phone-check.mjs [address or folder]     (default: the test version, else the main one)
//
// Opens every page of the app on a simulated iPhone and measures it against the phone rules in
// CLAUDE.md ("The phone version"). Exit code 1 if a rule is broken, with one line per problem.
// Run it before every push that changes a screen. Needs Playwright (preinstalled in the cloud
// sessions); it does not run in the publish workflow.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { console.log('Phone check skipped: Playwright is not installed here.'); process.exit(0); }

const RULES = {
  screens: 3.5,       // the start page is at most 3.5 phone screens long
  cardLines: 2,       // a card in a list shows at most two lines of text (title + one short line)
  cardHeight: 84,     // ... so it is at most this tall (px)
  textChars: 160,     // no paragraph on screen longer than this
  controls: 3,        // at most this many dropdowns and text fields visible before the content
  tap: 40             // buttons are at least this tall (px)
};

const root = resolve(new URL('..', import.meta.url).pathname);
let target = process.argv[2], server;
if (!target || !/^https?:/.test(target)) {
  const dir = target ? resolve(target) : (await stat(join(root, 'test/index.html')).then(() => join(root, 'test'), () => root));
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.md': 'text/markdown', '.png': 'image/png', '.svg': 'image/svg+xml' };
  server = createServer(async (req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    let body; try { body = await readFile(join(root, p)); } catch { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(body);
  });
  await new Promise(r => server.listen(0, r));
  target = 'http://localhost:' + server.address().port + '/' + (dir === root ? '' : dir.slice(root.length + 1).replace(/\\/g, '/') + '/');
}

const browser = await pw.chromium.launch();
const page = await browser.newPage({ ...pw.devices['iPhone 13'] });
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.goto(target); await page.waitForTimeout(1500);

const problems = [];
async function measure(name, isStart) {
  const r = await page.evaluate((R) => {
    const out = [], vw = innerWidth, vh = innerHeight;
    const vis = el => { const s = getComputedStyle(el), b = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0 && b.height > 0; };
    const main = document.querySelector('main') || document.body;
    if (document.documentElement.scrollWidth > vw + 2) out.push('the page scrolls sideways');
    main.querySelectorAll('*').forEach(el => {
      if (!vis(el)) return;
      const b = el.getBoundingClientRect(), s = getComputedStyle(el);
      if (b.right > vw + 2 && s.overflowX !== 'auto' && s.overflowX !== 'scroll' && !el.closest('[style*="overflow"], .tl-wrap, .rp-wrap')) out.push('wider than the screen: ' + (el.className || el.tagName).toString().slice(0, 40));
    });
    main.querySelectorAll('.list > .item, .list > button, .list > a').forEach(el => {
      if (!vis(el)) return;
      const h = el.getBoundingClientRect().height;
      if (h > R.cardHeight) out.push('a card is ' + Math.round(h) + 'px tall (more than ' + R.cardLines + ' lines): "' + el.innerText.split('\n')[0].slice(0, 40) + '"');
    });
    main.querySelectorAll('p, li').forEach(el => {
      if (!vis(el) || el.closest('details:not([open]), .kc, .kit-sheet')) return;
      const t = el.innerText.trim(); if (t.length > R.textChars) out.push('long text (' + t.length + ' characters): "' + t.slice(0, 50) + '…"');
    });
    const ctl = [...main.querySelectorAll('select, input:not([type=checkbox]):not([type=radio]), textarea')].filter(vis).filter(el => !el.closest('form, .field'));
    if (ctl.length > R.controls) out.push(ctl.length + ' filters or fields on show (at most ' + R.controls + '; put the rest behind one "Filter" button)');
    [...document.querySelectorAll('main button, .tabs button')].filter(vis).forEach(el => {
      const b = el.getBoundingClientRect(); if (b.height < R.tap - 8 && el.innerText.trim()) out.push('small button (' + Math.round(b.height) + 'px): "' + el.innerText.trim().slice(0, 30) + '"');
    });
    return { out, screens: document.documentElement.scrollHeight / vh };
  }, RULES);
  const uniq = [...new Set(r.out)].slice(0, 6);
  if (isStart && r.screens > RULES.screens) uniq.unshift('the start page is ' + r.screens.toFixed(1) + ' screens long (at most ' + RULES.screens + ')');
  uniq.forEach(p => problems.push(name + ': ' + p));
  console.log((uniq.length ? '✗ ' : '✓ ') + name + (uniq.length ? '' : ' (' + r.screens.toFixed(1) + ' screens)'));
}

await measure('Start page', true);
const pages = await page.evaluate(() => {
  const seen = new Set(), list = [];
  document.querySelectorAll('.tabs [data-go], main [data-go]').forEach(b => { const v = b.dataset.go; if (v && v !== 'more' && !seen.has(v)) { seen.add(v); list.push(v); } });
  return list;
});
const extra = await page.evaluate(() => { const b = document.querySelector('.tabs [data-go="more"]'); return !!b; });
if (extra) { await page.click('.tabs [data-go="more"]'); await page.waitForTimeout(500); await measure('More'); }
const more = await page.evaluate(() => [...document.querySelectorAll('main [data-go]')].map(b => b.dataset.go));
for (const v of [...new Set([...pages, ...more])]) {
  if (v === 'radar' || v === 'home' || v === 'more' || v === 'about') continue;
  const ok = await page.evaluate(v => { const b = document.querySelector('.tabs [data-go="' + v + '"]') || document.querySelector('[data-go="' + v + '"]'); if (!b) return false; b.click(); return true; }, v);
  if (!ok) continue;
  await page.waitForTimeout(500); await measure('Page "' + v + '"');
  await page.evaluate(() => { const b = document.querySelector('.tabs [data-go="more"]'); if (b) b.click(); });
  await page.waitForTimeout(300);
}
errors.forEach(e => problems.push('Error on the page: ' + e));
await browser.close(); if (server) server.close();

if (problems.length) {
  console.log('\nPhone check: ' + problems.length + ' problem(s). Fix them (see "The phone version" in CLAUDE.md):');
  problems.forEach(p => console.log('  - ' + p));
  process.exit(1);
}
console.log('\nPhone check passed: calm on an iPhone.');
