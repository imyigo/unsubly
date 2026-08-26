#!/usr/bin/env node
/* Paketlemeden önceki statik denetimler: sözdizimi, manifest bütünlüğü,
 * çeviri anahtarlarının kod ile birebir örtüşmesi. */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const problems = [];
const fail = (m) => problems.push(m);
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/* 1. sözdizimi */
for (const f of ['content.js', 'popup.js']) {
  try {
    execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' });
  } catch (e) {
    fail(`${f}: sözdizimi hatası\n${e.stderr}`);
  }
}

/* 2. manifest ve andığı dosyalar */
const manifest = JSON.parse(read('manifest.json'));
if (manifest.manifest_version !== 3) fail('manifest_version 3 olmalı');
if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) fail('version x.y.z olmalı: ' + manifest.version);

const referenced = [
  manifest.action.default_popup,
  ...Object.values(manifest.action.default_icon),
  ...Object.values(manifest.icons),
  ...manifest.content_scripts.flatMap((c) => c.js),
];
for (const f of referenced) {
  if (!fs.existsSync(path.join(ROOT, f))) fail(`manifest ${f} diyor ama dosya yok`);
}
if (manifest.permissions.some((p) => p !== 'storage')) {
  fail('beklenmeyen izin: ' + manifest.permissions.join(', '));
}

/* 3. uzak kod / hata ayıklama kalıntısı */
for (const f of ['content.js', 'popup.js', 'popup.html']) {
  const src = read(f);
  for (const bad of ['debugger', 'console.log', 'eval(', 'innerHTML = msg']) {
    if (src.includes(bad)) fail(`${f}: "${bad}" kalmış`);
  }
  const remote = src.match(/https?:\/\/(?!imyigit\.com|mail\.google\.com)[^\s'"`)]+/g);
  if (remote) fail(`${f}: beklenmeyen uzak adres: ${[...new Set(remote)].join(', ')}`);
}

/* 4. çeviriler */
const locales = fs.readdirSync(path.join(ROOT, '_locales'));
const load = (l) => JSON.parse(read(path.join('_locales', l, 'messages.json')));
const en = load('en');
const enKeys = Object.keys(en).sort();

if (manifest.default_locale !== 'en') fail('default_locale en olmalı');
for (const l of locales) {
  const m = load(l);
  const keys = Object.keys(m).sort();
  const missing = enKeys.filter((k) => !keys.includes(k));
  const extra = keys.filter((k) => !enKeys.includes(k));
  if (missing.length) fail(`_locales/${l}: eksik anahtar ${missing.join(', ')}`);
  if (extra.length) fail(`_locales/${l}: fazladan anahtar ${extra.join(', ')}`);
  for (const k of keys) {
    const a = Object.keys(en[k]?.placeholders || {}).length;
    const b = Object.keys(m[k]?.placeholders || {}).length;
    if (en[k] && a !== b) fail(`_locales/${l}/${k}: yer tutucu sayısı ${b}, en'de ${a}`);
    for (const name of Object.keys(m[k].placeholders || {})) {
      if (!m[k].message.includes('$' + name + '$')) {
        fail(`_locales/${l}/${k}: "$${name}$" iletide geçmiyor`);
      }
    }
  }
}

/* 5. locales/ üretimi güncel mi, iki dil listesi aynı mı */
try {
  execFileSync(process.execPath, [path.join(ROOT, 'tools/build-locales.js'), '--check'], {
    stdio: 'pipe',
  });
} catch (e) {
  fail(String(e.stderr || e.message).trim());
}

const langsOf = (file) => {
  const block = read(file).match(/const LANGS = \[([\s\S]*?)\];/);
  if (!block) return null;
  return [...block[1].matchAll(/\['([a-zA-Z_]+)',\s*'([^']*)'\]/g)].map((m) => m[1] + '=' + m[2]);
};
const langsContent = langsOf('content.js');
const langsPopup = langsOf('popup.js');
if (!langsContent || !langsPopup) fail('LANGS listesi bulunamadı');
else {
  if (langsContent.join('|') !== langsPopup.join('|')) {
    fail('content.js ve popup.js dil listeleri farklı');
  }
  for (const entry of langsContent) {
    const code = entry.split('=')[0];
    if (!locales.includes(code)) fail(`LANGS ${code} diyor ama _locales/${code} yok`);
  }
  for (const l of locales) {
    if (!langsContent.some((e) => e.startsWith(l + '='))) fail(`_locales/${l} LANGS listesinde yok`);
  }
}

/* 6. kodun andığı her anahtar tanımlı mı */
const used = new Set();
for (const f of ['content.js', 'popup.js']) {
  for (const m of read(f).matchAll(/(?<![\w.])t\('([A-Za-z][A-Za-z0-9]*)'/g)) used.add(m[1]);
}
for (const m of read('popup.html').matchAll(/data-i18n="([A-Za-z][A-Za-z0-9]*)"/g)) used.add(m[1]);
for (const k of used) if (!en[k]) fail(`kod t('${k}') diyor ama çevirisi yok`);
for (const k of enKeys) {
  if (!used.has(k) && !['appName', 'appDesc'].includes(k)) {
    fail(`_locales/en/${k}: kodda kullanılmıyor`);
  }
}

if (problems.length) {
  console.error('DENETİM BAŞARISIZ\n' + problems.map((p) => ' - ' + p).join('\n'));
  process.exit(1);
}
console.log(`denetim tamam — manifest v${manifest.version}, ${locales.length} dil, ${enKeys.length} dize`);
