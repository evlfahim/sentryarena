/** README validation script — verifies all required sections exist. */

import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '..');
const readmePath = join(projectRoot, 'README.md');

if (!existsSync(readmePath)) {
  console.error('FAIL: README.md not found');
  process.exit(1);
}

const content = readFileSync(readmePath, 'utf8');

const checks = [
  ['Quick Start', content.includes('Quick Start')],
  ['Controls', content.includes('Controls')],
  ['WASD', content.includes('WASD')],
  ['Settings', content.includes('Settings')],
  ['Level Editor', content.includes('Level Editor')],
  ['Architecture', content.includes('Architecture')],
  ['Plugin Integration', content.includes('Plugin Integration')],
  ['Adding a New Power-Up', content.includes('Adding a New Power-Up')],
  ['Adding a New Particle Effect', content.includes('Adding a New Particle Effect')],
  ['Adding a Custom Renderer', content.includes('Adding a Custom Renderer')],
  ['Adding a Custom Game Mode', content.includes('Adding a Custom Game Mode')],
  ['Level Format', content.includes('Level Format')],
  ['npm run dev', content.includes('npm run dev')],
  ['npm run build', content.includes('npm run build')],
  ['npm test', content.includes('npm test')],
];

let passed = 0;
for (const [name, ok] of checks) {
  if (!ok) {
    console.error('FAIL: ' + name);
    process.exitCode = 1;
  } else {
    console.log('OK: ' + name);
    passed++;
  }
}

console.log(passed + '/' + checks.length + ' README sections verified');
