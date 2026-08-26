#!/usr/bin/env node
/* _locales/<lang>/messages.json -> locales/<lang>.json
 *
 * chrome.i18n dili tarayıcıdan alır ve çalışma anında değiştirilemez. Kullanıcı
 * eklenti içinden bir dil seçtiğinde metinleri kendimiz yüklüyoruz; bunun için
 * çevirilerin "_" ile başlamayan (yani web_accessible_resources olabilen) bir
 * klasörde, yer tutucuları çözülmüş düz biçimde durması gerekiyor.
 *
 * Kaynak yine _locales/: manifest adı/açıklaması ve mağaza listelemesi onu okur.
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, '_locales');
const OUT = path.join(ROOT, 'locales');

/** "$sender$ — unsubscribed" + {sender:{content:"$1"}} -> "$1 — unsubscribed" */
function flatten(entry, where) {
  let text = entry.message;
  for (const [name, def] of Object.entries(entry.placeholders || {})) {
    const slot = String(def.content);
    if (!/^\$\d+$/.test(slot)) throw new Error(`${where}: beklenmeyen yer tutucu ${slot}`);
    const before = text;
    text = text.split('$' + name + '$').join(slot);
    if (text === before) throw new Error(`${where}: "$${name}$" iletide geçmiyor`);
  }
  const left = text.match(/\$[A-Za-z_][A-Za-z0-9_]*\$/);
  if (left) throw new Error(`${where}: çözülmemiş yer tutucu ${left[0]}`);
  return text;
}

function build(lang) {
  const src = JSON.parse(fs.readFileSync(path.join(SRC, lang, 'messages.json'), 'utf8'));
  const out = {};
  for (const [key, entry] of Object.entries(src)) out[key] = flatten(entry, `${lang}/${key}`);
  return JSON.stringify(out, null, 2) + '\n';
}

const langs = fs.readdirSync(SRC).filter((d) => fs.statSync(path.join(SRC, d)).isDirectory());

if (process.argv.includes('--check')) {
  const stale = [];
  for (const lang of langs) {
    const target = path.join(OUT, lang + '.json');
    if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== build(lang)) {
      stale.push(lang);
    }
  }
  const extra = fs.existsSync(OUT)
    ? fs.readdirSync(OUT).filter((f) => !langs.includes(f.replace(/\.json$/, '')))
    : [];
  if (stale.length || extra.length) {
    console.error(
      'locales/ güncel değil' +
        (stale.length ? ' — eski: ' + stale.join(', ') : '') +
        (extra.length ? ' — fazlalık: ' + extra.join(', ') : '') +
        '\n"npm run locales" ile yeniden üretin.'
    );
    process.exit(1);
  }
  console.log(`locales/ güncel — ${langs.length} dil`);
} else {
  fs.mkdirSync(OUT, { recursive: true });
  for (const lang of langs) fs.writeFileSync(path.join(OUT, lang + '.json'), build(lang));
  console.log(`locales/ üretildi — ${langs.length} dil`);
}
