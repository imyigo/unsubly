/* content.js'i sahte Gmail üzerinde uçtan uca koşturur.
 * Panel dışarıya hiçbir şey ihraç etmiyor; testler de kullanıcı gibi
 * yalnızca gölge DOM üzerinden tıklayarak ilerliyor. */
(() => {
  'use strict';

  const out = document.getElementById('results');
  const results = [];
  const line = (s) => { out.textContent += '\n' + s; };

  const check = (name, cond, detail = '') => {
    results.push({ name, pass: !!cond, detail });
    line((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '   [' + detail + ']' : ''));
  };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function waitUntil(fn, timeout = 60000, step = 100) {
    const end = Date.now() + timeout;
    for (;;) {
      const v = fn();
      if (v) return v;
      if (Date.now() > end) return null;
      await sleep(step);
    }
  }

  const root = () => {
    const h = document.getElementById('unsubly-host');
    return h && h.shadowRoot;
  };
  const rows = () => [...root().querySelectorAll('ul li:not(.head)')].filter((li) => li.querySelector('.name'));
  const rowFor = (name) => rows().find((li) => li.querySelector('.name').textContent === name);
  const rowsFor = (name) => rows().filter((li) => li.querySelector('.name').textContent === name);
  const logLines = () => [...root().querySelectorAll('.log div')].map((d) => d.textContent);
  const running = () => !root().querySelector('.overlay').classList.contains('hidden');

  const BEHAVIOUR = {
    'acme@news.example.com': 'ok',
    'beta@digest.example.com': 'ok',
    'cinar@bulten.example.com': 'ok',
    'dup-a@example.com': 'ok',
    'dup-b@example.com': 'ok',
    'legacy@example.com': 'ok',
    'nodialog@example.com': 'no-dialog',
    'stuck@example.com': 'stuck',
    'zenith@example.com': 'cant',
    'zephyr@example.com': 'cant',
    'zodiac@example.com': 'cant',
  };

  const CANT = ['zenith@example.com', 'zephyr@example.com', 'zodiac@example.com'];

  const setMode = async (mode) => {
    const sel = root().querySelector('.fb select');
    sel.value = mode;
    sel.dispatchEvent(new Event('change'));
    await sleep(120);
    return sel;
  };

  async function main() {
    out.textContent = 'Unsubly — uçtan uca doğrulama';

    // Panel kendiliğinden kuruluyor (#sub), launcher'a basıp açıyoruz.
    const launcher = await waitUntil(() => root() && root().querySelector('.launcher'), 10000);
    check('panel yüklendi', !!launcher);
    launcher.click();
    await sleep(300);

    /* --- T1: tarama ve sıralama --- */
    check('11 gönderen listelendi', rows().length === 11, rows().length + ' satır');
    const names = rows().map((li) => li.querySelector('.name').textContent);
    check(
      'alfabetik sıralı (Ç, C ile D arasında)',
      names.join('|') === ['Acme News', 'Beta Digest', 'Çınar Bülten', 'Duplicate Co',
        'Duplicate Co', 'Legacy Kept Sender', 'No Dialog Ltd', 'Stuck Dialog Inc',
        'Zenith Media', 'Zephyr Press', 'Zodiac Club'].join('|'),
      names.join(', ')
    );
    check('adres ve sayı meta satırında', /acme@news\.example\.com/.test(rowFor('Acme News').querySelector('.meta').textContent));

    /* --- T2: 1.1.0 biçimindeki koruma kaydı hâlâ tanınıyor --- */
    const legacy = rowFor('Legacy Kept Sender');
    check('eski (ada göre) koruma kaydı korunuyor', legacy.classList.contains('kept'));
    check('korunan satırın kutusu kilitli', legacy.querySelector('input').disabled === true);

    /* --- T3: aynı ada sahip iki gönderen ayrı kimlikler --- */
    const dups = rowsFor('Duplicate Co');
    check('aynı adlı iki gönderen ayrı listeleniyor', dups.length === 2);
    const dupB = dups.find((li) => /dup-b@/.test(li.querySelector('.meta').textContent));
    dupB.querySelector('.pin').click();
    await sleep(150);
    const dupsAfter = rowsFor('Duplicate Co');
    const keptFlags = dupsAfter.map((li) => li.classList.contains('kept'));
    check('koruma yalnızca seçilen adrese uygulandı', keptFlags.filter(Boolean).length === 1, JSON.stringify(keptFlags));
    const keptB = dupsAfter.find((li) => /dup-b@/.test(li.querySelector('.meta').textContent));
    check('korunan olan dup-b (ad değil adres eşleşti)', keptB.classList.contains('kept'));

    /* --- T4: koruma listesi adresle saklanıyor --- */
    check(
      'koruma kaydı adres olarak yazıldı',
      (window.__storage.keepList || []).includes('dup-b@example.com'),
      JSON.stringify(window.__storage.keepList)
    );

    /* --- T5: tümünü seç korunanları atlıyor --- */
    root().querySelector('.all').click();
    await sleep(150);
    const checkedNames = rows().filter((li) => li.querySelector('input').checked)
      .map((li) => li.querySelector('.name').textContent);
    check('tümünü seç korunanlara dokunmuyor', checkedNames.length === 9, checkedNames.length + ' seçili');
    check('başlat düğmesi 9 diyor', /9/.test(root().querySelector('.start').textContent), root().querySelector('.start').textContent);

    /* --- T6: panel boşta yeniden çizilmiyor (kaydırma korunur) --- */
    const node = rows()[0];
    const ul = root().querySelector('ul');
    ul.scrollTop = 40;
    await sleep(2600); // iki tick
    check('boşta liste yeniden kurulmuyor', node.isConnected, 'düğüm kimliği korundu');
    check('kaydırma konumu korundu', ul.scrollTop === 40, 'scrollTop=' + ul.scrollTop);
    check('seçim tick sonrası duruyor', rows().filter((li) => li.querySelector('input').checked).length === 9);

    /* --- T7: iptal --- */
    root().querySelector('.delay input').value = '300';
    root().querySelector('.start').click();
    await waitUntil(() => window.__clicked.length >= 1, 10000);
    const cancelBtn = root().querySelector('.ocancel');
    const tCancel = Date.now();
    cancelBtn.click();
    const stopped = await waitUntil(() => !running(), 15000);
    check('iptal çalışmayı durdurdu', !!stopped, (Date.now() - tCancel) + 'ms');
    check('iptal günlüğe tek satır yazdı', logLines().some((l) => /Cancelled/.test(l)), logLines()[0] || '');

    /* --- T8: tam koşum --- */
    window.__clicked.length = 0;
    root().querySelector('.all').click();
    await sleep(200);
    const pending = rows().filter((li) => li.querySelector('input').checked)
      .map((li) => (li.querySelector('.meta').textContent.match(/[\w.-]+@[\w.-]+/) || [''])[0]);
    const expectOk = pending.filter((e) => BEHAVIOUR[e] === 'ok');
    root().querySelector('.start').click();
    const done = await waitUntil(() => !running(), 90000);
    check('koşum tamamlandı', !!done);

    const logs = logLines();
    check(
      'başarılı olanlar listeden düştü',
      expectOk.every((e) => window.__removed.includes(e)),
      'beklenen ' + expectOk.length + ', düşen ' + window.__removed.length
    );
    check(
      'onay penceresi açılmayan atlandı',
      logs.some((l) => /No Dialog Ltd .* did not open/.test(l)),
      logs.find((l) => /No Dialog/.test(l)) || 'log yok'
    );
    check(
      'kapanmayan pencere BAŞARISIZ sayıldı',
      logs.some((l) => /Stuck Dialog Inc — could not confirm/.test(l)) &&
        !logs.some((l) => /Stuck Dialog Inc — unsubscribed/.test(l)),
      logs.find((l) => /Stuck/.test(l)) || 'log yok'
    );
    check(
      'özet 5 atlanan bildiriyor',
      logs.some((l) => /Done — \d+ succeeded, 5 skipped/.test(l)),
      logs.find((l) => /Done —/.test(l)) || 'log yok'
    );

    /* --- yedek mod kapalıyken: çıkılamayan tanınıyor, tıklanmıyor --- */
    check(
      'çıkılamayan gönderen atlandı olarak bildirildi',
      logs.some((l) => /Zephyr Press — Gmail can't unsubscribe from this one, skipped/.test(l)),
      logs.find((l) => /Zephyr/.test(l)) || 'log yok'
    );
    check(
      'atla modunda engelleme de site de yok',
      window.__blocked.length === 0 && window.__sited.length === 0,
      'blocked=' + window.__blocked.length + ' sited=' + window.__sited.length
    );
    check(
      'uzun açıklama metni onay düğmesi sanılmadı',
      !logs.some((l) => /Zephyr Press — unsubscribed/.test(l)),
      logs.find((l) => /Zephyr/.test(l)) || ''
    );

    /* --- T9: korunanlara hiç dokunulmadı --- */
    check(
      'korunan gönderenlere hiç tıklanmadı',
      !window.__removed.includes('legacy@example.com') && !window.__removed.includes('dup-b@example.com'),
      'silinen: ' + window.__removed.join(', ')
    );
    check('mutlak XPath yemi tıklanmadı', window.__decoyClicked === false);
    check(
      'yalnızca gerçekten çıkılanlar silindi',
      window.__removed.every((e) => BEHAVIOUR[e] === 'ok'),
      window.__removed.join(', ')
    );

    /* --- T11: göndereni engelle modu --- */
    await setMode('block');
    root().querySelector('.all').click();
    await sleep(200);
    root().querySelector('.start').click();
    const blockDone = await waitUntil(() => !running(), 60000);
    check('engelle modu koşumu bitti', !!blockDone);
    check(
      'üç gönderen de engellendi (ikinci onay dahil)',
      CANT.every((e) => window.__blocked.includes(e)),
      'engellenen: ' + window.__blocked.join(', ')
    );
    const blockLogs = logLines();
    check(
      'engelleme günlüğe ayrı yazıldı',
      blockLogs.some((l) => /Zephyr Press — no one-click unsubscribe, sender blocked/.test(l)),
      blockLogs.find((l) => /Zephyr/.test(l)) || 'log yok'
    );
    check(
      'engellenen başarılı sayılmadı, özet ayrı',
      blockLogs.some((l) => /Done — 0 unsubscribed, 3 blocked, 0 sent/.test(l)),
      blockLogs.find((l) => /Done — \d+ unsubscribed/.test(l)) || 'log yok'
    );
    check('engelle modunda site açılmadı', window.__sited.length === 0);

    /* --- T12: gönderenin sitesini aç modu --- */
    await setMode('site');
    root().querySelector('.all').click();
    await sleep(200);
    root().querySelector('.start').click();
    const siteDone = await waitUntil(() => !running(), 60000);
    check('site modu koşumu bitti', !!siteDone);
    check(
      'üç gönderen için site açıldı',
      CANT.every((e) => window.__sited.includes(e)),
      'açılan: ' + window.__sited.join(', ')
    );
    check(
      'site modunda fazladan engelleme yok',
      window.__blocked.length === CANT.length,
      'engellenen: ' + window.__blocked.length
    );
    const siteLogs = logLines();
    check(
      'site özeti ayrı sayıyor',
      siteLogs.some((l) => /Done — 0 unsubscribed, 0 blocked, 3 sent/.test(l)),
      siteLogs.find((l) => /Done — \d+ unsubscribed/.test(l)) || 'log yok'
    );

    /* --- T13: mod kalıcı ve koşum sırasında kilitli --- */
    check(
      'mod tercihi kaydedildi',
      window.__storage.fallbackMode === 'site',
      String(window.__storage.fallbackMode)
    );

    /* --- T14: dil seçici --- */
    const langSel = root().querySelector('.langsel');
    check('dil seçici panelde var', !!langSel);
    check(
      'otomatik + 12 dil listeleniyor',
      langSel && langSel.options.length === 13,
      (langSel ? langSel.options.length : 0) + ' seçenek'
    );
    check(
      'diller kendi adlarıyla yazılı',
      [...langSel.options].map((o) => o.textContent).join('|') ===
        ['Automatic (browser)', 'English', 'Türkçe', 'Deutsch', 'Español', 'Français',
         'Bahasa Indonesia', 'Italiano', '日本語', 'Nederlands', 'Polski',
         'Português (BR)', 'Русский'].join('|'),
      [...langSel.options].map((o) => o.textContent).join(', ')
    );

    const setLang = async (v) => {
      langSel.value = v;
      langSel.dispatchEvent(new Event('change'));
      await waitUntil(() => root().querySelector('h1').textContent !== headingBefore, 5000);
      await sleep(150);
    };

    let headingBefore = root().querySelector('h1').textContent;
    check('varsayılan tarayıcı dilinde (İngilizce)', headingBefore === 'Bulk unsubscribe', headingBefore);

    await setLang('tr');
    check(
      'panel Türkçeye geçti',
      root().querySelector('h1').textContent === 'Toplu abonelik iptali',
      root().querySelector('h1').textContent
    );
    check(
      'düğmeler de çevrildi',
      root().querySelector('.all').textContent === 'Tümünü seç' &&
        root().querySelector('.launcher').textContent === 'Abonelikleri yönet',
      root().querySelector('.all').textContent
    );
    check(
      'yer tutucular seçili dilde doldu',
      /^\d+ abonelik$/.test(root().querySelector('.count').textContent),
      root().querySelector('.count').textContent
    );
    check(
      'yedek mod seçenekleri de Türkçe',
      root().querySelector('.fb select option[value="block"]').textContent === 'göndereni engelle',
      root().querySelector('.fb select option[value="block"]').textContent
    );
    check('dil tercihi kaydedildi', window.__storage.uiLanguage === 'tr', String(window.__storage.uiLanguage));

    headingBefore = root().querySelector('h1').textContent;
    await setLang('auto');
    check(
      'otomatiğe dönünce tarayıcı diline geri döndü',
      root().querySelector('h1').textContent === 'Bulk unsubscribe',
      root().querySelector('h1').textContent
    );
    check('otomatik tercihi de kaydedildi', window.__storage.uiLanguage === 'auto', String(window.__storage.uiLanguage));

    /* --- T10: i18n --- */
    check('eksik çeviri anahtarı yok', window.__missingKeys.size === 0, [...window.__missingKeys].join(', '));

    const failed = results.filter((r) => !r.pass);
    line('\n' + (failed.length ? 'SONUÇ: ' + failed.length + ' BAŞARISIZ' : 'SONUÇ: ' + results.length + '/' + results.length + ' GEÇTI'));
    window.__done = { total: results.length, failed: failed.length, results };
    document.title = failed.length ? 'FAIL ' + failed.length : 'PASS ' + results.length;
  }

  main().catch((e) => {
    line('HATA: ' + (e && e.stack || e));
    window.__done = { total: results.length, failed: 99, error: String(e) };
    document.title = 'ERROR';
  });
})();
