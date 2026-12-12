// Release: copy the test version to the main version.
//   node tools/release.mjs
// Run only when the user asks for a release (the four-eyes moment: someone has reviewed the test version).
// Copies test/index.html -> index.html and test/docs/ -> docs/, after checking that
// the tests pass and that the newest entry in VERSIONS is a released version (no "-test").
import { readFileSync, writeFileSync, existsSync, rmSync, cpSync } from 'node:fs';
import { execSync } from 'node:child_process';

if (!existsSync('test/index.html')) { console.error('There is no test version yet (test/index.html).'); process.exit(1); }
const html = readFileSync('test/index.html', 'utf8');
const m = html.match(/<script id="versions">([\s\S]*?)<\/script>/);
if (!m) { console.error('test/index.html has no <script id="versions"> block.'); process.exit(1); }
const VERSIONS = new Function(m[1] + '; return VERSIONS;')();
if (/-test/.test(VERSIONS[0].version)) {
  console.error(`The newest version is ${VERSIONS[0].version}. Add a released version (for example ${VERSIONS[0].version.replace(/-test.*/, '')}) at the top of VERSIONS first.`);
  process.exit(1);
}
if (existsSync('package.json')) execSync('npm test', { stdio: 'inherit' });
// The test version loads the kit from ../kit/; the main version from kit/.
writeFileSync('index.html', html.replace(/(["'])\.\.\/kit\//g, '$1kit/'));
if (existsSync('test/docs')) { rmSync('docs', { recursive: true, force: true }); cpSync('test/docs', 'docs', { recursive: true }); }
console.log(`Released ${VERSIONS[0].version}: test/ copied to the main version. Commit and push to publish.`);
