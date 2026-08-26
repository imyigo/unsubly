#!/usr/bin/env node
/* Testleri başsız Chrome'da koşturur: içerik betiğini sahte bir Gmail
 * abonelik sayfasında uçtan uca çalıştırıp sonucu basar.
 * --virtual-time-budget zamanlayıcıları ileri sardığından, koddaki 8 saniyelik
 * bekleme sınırları gerçek zamanda beklenmez. */
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const CHROME =
  process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'text/plain' });
  res.end(fs.readFileSync(file));
});

const die = (code, msg) => { console.error(msg); server.close(); process.exit(code); };

server.listen(0, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${server.address().port}/test/harness.html`;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'unsubly-'));
  const chrome = spawn(CHROME, [
    '--headless', '--disable-gpu', '--no-first-run',
    '--user-data-dir=' + profile,
    '--virtual-time-budget=75000',
    '--dump-dom', url,
  ]);

  let dom = '';
  chrome.stdout.on('data', (c) => {
    dom += c;
    // DOM dökümü geldi; Chrome'un kendiliğinden kapanmasını bekleme.
    if (dom.includes('</html>')) chrome.kill();
  });
  chrome.on('error', (e) => die(2, 'Chrome çalıştırılamadı: ' + e.message +
    '\nCHROME_PATH ortam değişkeniyle yol verebilirsiniz.'));

  const guard = setTimeout(() => { chrome.kill('SIGKILL'); }, 90000);

  chrome.on('close', () => {
    clearTimeout(guard);
    server.close();
    fs.rmSync(profile, { recursive: true, force: true });

    const m = dom.match(/<pre id="results">([\s\S]*?)<\/pre>/);
    if (!m) die(2, 'Sonuç bloğu bulunamadı — testler koşmadı.');
    const text = m[1]
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>').replace(/&quot;/g, '"').trim();
    console.log(text);

    const failed = (text.match(/^FAIL /gm) || []).length;
    const passed = (text.match(/^PASS /gm) || []).length;
    if (failed) die(1, `\n${failed} test başarısız.`);
    if (!passed || !/SONUÇ:/.test(text)) die(1, '\nKoşum tamamlanmadı.');
    console.log(`\n${passed} test geçti.`);
  });
});
