#!/usr/bin/env node
/* Web Store'a yüklenecek zip'i üretir. Yalnızca eklentinin çalışması için
 * gereken dosyalar girer: depo, testler, tanıtım varlıkları dışarıda kalır. */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
const out = path.join(ROOT, 'store', `unsubly-v${manifest.version}.zip`);

const INCLUDE = [
  'manifest.json',
  'content.js',
  'popup.html',
  'popup.js',
  'icons/icon16.png',
  'icons/icon32.png',
  'icons/icon48.png',
  'icons/icon128.png',
  '_locales',
  'locales',
];

for (const f of INCLUDE) {
  if (!fs.existsSync(path.join(ROOT, f))) {
    console.error('eksik dosya: ' + f);
    process.exit(1);
  }
}

fs.mkdirSync(path.join(ROOT, 'store'), { recursive: true });
fs.rmSync(out, { force: true });

execFileSync('zip', ['-r', '-X', '-q', out, ...INCLUDE, '-x', '*.DS_Store'], { cwd: ROOT });

const listed = execFileSync('zip', ['-sf', out], { encoding: 'utf8' })
  .split('\n').map((l) => l.trim()).filter((l) => l && !l.endsWith('/') && !l.includes(' '));

const leaked = listed.filter((f) =>
  f.startsWith('test/') || f.startsWith('tools/') || f.startsWith('store/') ||
  f.startsWith('video/') || f.endsWith('.md') || f.includes('icon512'));
if (leaked.length) {
  console.error('pakete sızan dosyalar: ' + leaked.join(', '));
  process.exit(1);
}

const size = fs.statSync(out).size;
console.log(`${path.relative(ROOT, out)} — ${listed.length} dosya, ${(size / 1024).toFixed(1)} KB`);
