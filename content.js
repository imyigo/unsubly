/* Unsubly — Gmail toplu abonelik iptali (içerik betiği)
 * Abonelik yöneticisindeki listeleri tarar, kullanıcıya seçim paneli sunar,
 * seçilenler için sırayla "Abonelikten çık" -> onay akışını yürütür.
 * Arayüz metinleri chrome.i18n üzerinden gelir (_locales/).
 */
(() => {
  'use strict';
  if (window.__unsublyLoaded) return;
  window.__unsublyLoaded = true;

  // Seçili dilin metinleri. null ise chrome.i18n, yani tarayıcının dili geçerli.
  // chrome.i18n çalışma anında değiştirilemediği için, kullanıcı bir dil
  // seçtiğinde metinleri locales/<dil>.json içinden kendimiz okuyoruz.
  let messages = null;

  const t = (key, ...subs) => {
    const own = messages && messages[key];
    if (own) return own.replace(/\$(\d+)/g, (_, i) => String(subs[i - 1] ?? ''));
    return chrome.i18n.getMessage(key, subs.length ? subs.map(String) : undefined) || key;
  };

  // Diller kendi adlarıyla yazılır; bunlar arayüz dilinden bağımsızdır.
  const LANGS = [
    ['en', 'English'],
    ['tr', 'Türkçe'],
    ['de', 'Deutsch'],
    ['es', 'Español'],
    ['fr', 'Français'],
    ['id', 'Bahasa Indonesia'],
    ['it', 'Italiano'],
    ['ja', '日本語'],
    ['nl', 'Nederlands'],
    ['pl', 'Polski'],
    ['pt_BR', 'Português (BR)'],
    ['ru', 'Русский'],
  ];

  const isLang = (v) => v === 'auto' || LANGS.some(([code]) => code === v);

  async function loadMessages(lang) {
    if (lang === 'auto') {
      messages = null;
      return true;
    }
    try {
      const res = await fetch(chrome.runtime.getURL('locales/' + lang + '.json'));
      if (!res.ok) throw new Error(String(res.status));
      messages = await res.json();
      return true;
    } catch {
      // Dosya okunamazsa tarayıcı diline düş: arayüz boş kalmasın.
      messages = null;
      return false;
    }
  }

  /* ---------- metin yardımcıları ---------- */

  // Aksan/Türkçe harf farklarını siler, karşılaştırılabilir hale getirir.
  const norm = (s) =>
    (s || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/ı/g, 'i')
      .replace(/\s+/g, ' ')
      .trim();

  // Gmail'in arayüz dili, eklentininkinden farklı olabilir. Bu yüzden buton
  // metinleri TÜM dillerin birleşimiyle aranır; fazladan varyant zarar vermez,
  // çünkü eşleşme yalnızca satır içinde ve onay penceresi içinde denenir.
  const UNSUB_LABELS = [
    'unsubscribe',
    'abonelikten cik', 'aboneligi iptal',
    'abbestellen', 'abmelden',
    'anular suscripcion', 'cancelar suscripcion', 'darse de baja',
    'se desabonner', 'desabonnement',
    'annulla iscrizione', 'annulla abbonamento', 'cancella iscrizione',
    'uitschrijven', 'afmelden',
    'anuluj subskrypcje', 'zrezygnuj z subskrypcji', 'wypisz sie',
    'cancelar inscricao', 'cancelar assinatura',
    'отписаться', 'отказаться от подписки', 'отменить подписку',
    '登録解除', '配信停止', '購読解除',
    'berhenti berlangganan', 'batalkan langganan',
  ].map(norm);

  const CONFIRM_LABELS = [
    'unsubscribe from list', 'unsubscribe from mailing list', 'leave mailing list', 'unsubscribe',
    'e-posta listesinden cik', 'e posta listesinden cik', 'listeden cik', 'abonelikten cik',
    'aus mailingliste austragen', 'newsletter abbestellen', 'abbestellen', 'abmelden',
    'anular suscripcion a la lista', 'anular suscripcion', 'cancelar suscripcion',
    'se desabonner de la liste', 'se desabonner',
    'annulla iscrizione alla lista', 'annulla iscrizione',
    'uitschrijven voor mailinglijst', 'uitschrijven', 'afmelden',
    'anuluj subskrypcje listy', 'anuluj subskrypcje', 'zrezygnuj z subskrypcji',
    'cancelar inscricao na lista', 'cancelar inscricao', 'cancelar assinatura',
    'отписаться от рассылки', 'отписаться', 'отказаться от подписки',
    'メーリングリストの登録を解除', '登録解除', '配信停止',
    'berhenti berlangganan milis', 'berhenti berlangganan',
  ].map(norm);

  // Gmail tek tıkla çıkamadığı listelerde onay yerine iki seçenek sunar:
  // göndereni engelle, ya da gönderenin sitesine git. Bunlar da konuma göre
  // değil etiketle aranır.
  const BLOCK_LABELS = [
    'block', 'block sender', 'block this sender',
    'engelle', 'gondereni engelle',
    'blockieren', 'absender blockieren',
    'bloquear', 'bloquear remitente', 'bloquear remetente',
    'bloquer',
    'blocca', 'blocca mittente',
    'blokkeren', 'afzender blokkeren',
    'zablokuj', 'zablokuj nadawce',
    'заблокировать', 'заблокировать отправителя',
    'ブロック', '送信者をブロック',
    'blokir', 'blokir pengirim',
  ].map(norm);

  const SITE_LABELS = [
    'go to website', 'go to the website', 'visit website', 'website',
    'web sitesine git', 'siteye git', 'web sitesini ziyaret',
    'zur website', 'website besuchen', 'webseite',
    'ir al sitio web', 'visitar el sitio web', 'ir al sitio',
    'acceder au site', 'aller sur le site', 'visiter le site',
    'vai al sito', 'visita il sito',
    'ga naar de website', 'ga naar website', 'website bezoeken',
    'przejdz do witryny', 'otworz witryne', 'przejdz do strony',
    'acessar o site', 'ir para o site', 'visitar o site',
    'перейти на сайт', 'открыть сайт', 'посетить сайт',
    'ウェブサイトにアクセス', 'サイトにアクセス', 'ウェブサイトへ',
    'buka situs web', 'kunjungi situs web', 'buka situs',
  ].map(norm);

  const FALLBACK_MODES = ['skip', 'block', 'site'];

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Türkçe alfabe sırası. Varsayılan (variant) duyarlılık şart: 'base' olsaydı
  // C ile Ç eşit sayılır, harf başlıkları C/Ç/C diye tekrar ederdi.
  const collator = new Intl.Collator(undefined, { numeric: true });

  // Başlık harfi: yerele göre büyütme (tr'de i>İ). Harf değilse '#' grubuna düşer.
  const letterOf = (name) => {
    const c = (name || '').trim().charAt(0);
    return /\p{L}/u.test(c) ? c.toLocaleUpperCase() : '#';
  };

  // Satır metninden gönderen adresini çıkarır; kimliğin sabit parçası budur.
  const emailIn = (s) => {
    const m = (s || '').match(/[^\s<>()[\],;:"]+@[^\s<>()[\],;:"]+\.[a-z]{2,}/i);
    return m ? m[0].toLowerCase() : '';
  };

  const labelOf = (el) =>
    norm(el.getAttribute('aria-label') || el.innerText || el.textContent);

  // Ölçüye değil CSS'e bakar: yeni eklenen ya da açılış animasyonundaki
  // düğümlerde getBoundingClientRect() henüz 0x0 döndüğü için güvenilmez.
  const isVisible = (el) => {
    if (!el || !el.isConnected) return false;
    if (typeof el.checkVisibility === 'function') {
      return el.checkVisibility({ checkVisibilityCSS: true });
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  // İç içe eşleşmelerden en derindekini seçer (kapsayıcı div yerine gerçek buton).
  const innermost = (els) =>
    els.filter((e) => !els.some((o) => o !== e && e.contains(o)));

  /* ---------- durum ---------- */

  const state = {
    entries: [], // { id, legacy, name, meta, email, row, btn }
    selected: new Set(),
    keep: new Set(), // kalıcı koruma listesi
    fallback: 'skip', // çıkılamayan listelerde ne yapılsın
    language: 'auto', // 'auto' = tarayıcı dili
    running: false,
    stopRequested: false,
  };

  let host = null; // shadow DOM kökünü barındıran element
  let ui = null;

  const inPanel = (el) => host && host.contains(el);

  /* ---------- sayfa tarama ---------- */

  function scan() {
    const candidates = [...document.querySelectorAll('button, [role="button"]')]
      .filter((el) => !inPanel(el) && isVisible(el))
      .filter((el) => {
        const l = labelOf(el);
        return l && UNSUB_LABELS.some((x) => l.includes(x));
      });

    const perRow = new Map();
    for (const btn of innermost(candidates)) {
      const row = btn.closest('tr');
      if (!row || perRow.has(row)) continue;
      perRow.set(row, btn);
    }

    const seen = new Map();
    const entries = [];
    for (const [row, btn] of perRow) {
      const texts = [...row.querySelectorAll('td')]
        .map((td) => (td.innerText || '').replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .filter((x) => !UNSUB_LABELS.some((u) => norm(x).includes(u)))
        // Avatar hücresi gönderenin baş harfini içerir ("G"); isim sanılmasın.
        .filter((x) => [...x].length > 1);

      const name = texts[0] || t('unknownSender');
      const meta = texts.slice(1).join(' · ');
      // Kimlik önce adresten kurulur: görünen ad değişse de, aynı ad listede
      // iki kez geçse de adres sabit kalır. Koruma listesi buna bağlı olduğu
      // için sıraya göre üretilen "Ad #2" anahtarları güvenli değildi.
      const email = emailIn(row.innerText || '');
      const base = email || 'name:' + norm(name);
      const n = (seen.get(base) || 0) + 1;
      seen.set(base, n);
      entries.push({
        id: n > 1 ? base + '#' + n : base,
        legacy: n > 1 ? name + ' #' + n : name, // 1.1.0 kayıtlarıyla uyum
        name,
        meta,
        email,
        row,
        btn,
      });
    }

    entries.sort((a, b) => collator.compare(a.name, b.name));
    state.entries = entries;

    const ids = new Set(entries.map((e) => e.id));
    for (const k of [...state.selected]) if (!ids.has(k)) state.selected.delete(k);
    return entries;
  }

  // Aynı adresten iki satır varsa "#2" eki düşebilir; teki de kabul et.
  const entryById = (id) =>
    state.entries.find((e) => e.id === id) ||
    state.entries.find((e) => e.id === id.replace(/#\d+$/, ''));

  const nameOf = (id) => (entryById(id) || {}).name || id;

  // 1.1.0'da koruma listesi görünen adı saklıyordu; o kayıtlar da tanınmalı,
  // yoksa güncelleme sonrası korunan gönderenler korumasız kalırdı.
  const keepForms = (e) => [e.id, e.legacy, e.name];
  const isKept = (e) => keepForms(e).some((k) => state.keep.has(k));

  /* ---------- onay penceresi ---------- */

  const openDialogs = () =>
    [...document.querySelectorAll('[role="alertdialog"], [role="dialog"]')].filter(
      (d) => isVisible(d) && !inPanel(d)
    );

  // Düğme metni kısadır. Sınır olmasa, gövde metnini kapsayan bir sarmalayıcı
  // ("...unsubscribe..." geçen bir paragraf) düğme sanılıp tıklanabilirdi.
  const MAX_LABEL = 60;

  function findButtonIn(dialog, labels) {
    const pick = (sel) => {
      const matches = [...dialog.querySelectorAll(sel)]
        .filter((el) => isVisible(el))
        .filter((el) => {
          const l = labelOf(el);
          return l && l.length <= MAX_LABEL && labels.some((x) => l.includes(x));
        });
      return innermost(matches)[0] || null;
    };
    // Gerçek denetimler önce; [jsaction] yalnızca hiçbiri eşleşmezse.
    return pick('button, [role="button"], a[href]') || pick('[jsaction]');
  }

  // stale: tıklamadan önce zaten açık olan pencereler. Onlar bu satıra ait
  // değildir; onaylanırsa başka bir gönderenden çıkılmış olur.
  function findInNewDialogs(stale, labels, skipDialog) {
    for (const d of openDialogs()) {
      if (stale && stale.has(d)) continue;
      if (skipDialog && d === skipDialog) continue;
      const el = findButtonIn(d, labels);
      if (el) return el;
    }
    // Bilinen bir etiketle eşleşen düğme yoksa satır atlanır. Konuma göre
    // (mutlak XPath) tahmin yürütmek, Gmail'de rastgele bir düğmeye basmak
    // demek olurdu; geri alınamayan bir işlemde bu riske değmez.
    return null;
  }

  const findConfirmButton = (stale) => findInNewDialogs(stale, CONFIRM_LABELS);

  const dialogOpen = () => openDialogs().length > 0;

  // İptale hızlı yanıt versin diye bekleme sırasında da durma isteğine bakar.
  async function waitFor(fn, timeout, step = 150) {
    const end = Date.now() + timeout;
    for (;;) {
      if (state.stopRequested) return null;
      const v = fn();
      if (v) return v;
      if (Date.now() > end) return null;
      await sleep(step);
    }
  }

  function pressEscape() {
    for (const type of ['keydown', 'keyup']) {
      document.body.dispatchEvent(
        new KeyboardEvent(type, {
          key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true,
        })
      );
    }
  }

  // Açık kalmış bir onay penceresi bir sonraki satırın penceresi sanılabilir.
  // Devam etmeden önce gerçekten kapandığını doğrula.
  async function clearDialogs(timeout = 3000) {
    if (!dialogOpen()) return true;
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      pressEscape();
      await sleep(250);
      if (!dialogOpen()) return true;
    }
    return !dialogOpen();
  }

  /* ---------- toplu işlem ---------- */

  async function runBatch() {
    if (state.running) return;
    const order = new Map(state.entries.map((e, i) => [e.id, i]));
    const targets = [...state.selected]
      .filter((k) => {
        const e = entryById(k);
        return e && !isKept(e);
      })
      .sort((a, b) => (order.get(a) ?? 1e9) - (order.get(b) ?? 1e9));

    if (!targets.length) {
      log(t('logNoSelection'), 'warn');
      return;
    }

    state.running = true;
    state.stopRequested = false;
    const delay = Math.max(300, parseInt(ui.delay.value, 10) || 1500);
    const mode = state.fallback;
    let ok = 0;
    let fail = 0;
    let blocked = 0;
    let opened = 0;
    const handled = () => ok + fail + blocked + opened;

    ui.fallback.disabled = true;
    ui.lang.disabled = true;
    showOverlay(targets.length);
    render();

    // Ekranda asılı kalmış bir pencere varsa ilk satır onu onaylardı.
    if (!(await clearDialogs())) {
      log(t('logStrayDialog'), 'err');
      state.running = false;
      ui.fallback.disabled = false;
      ui.lang.disabled = false;
      hideOverlay();
      render(true);
      return;
    }

    for (let i = 0; i < targets.length; i++) {
      if (state.stopRequested) break;
      const id = targets[i];
      updateOverlay(handled(), targets.length, nameOf(id));

      scan();
      const entry = entryById(id);
      if (!entry || !entry.btn.isConnected) {
        log(t('logRowMissing', nameOf(id)), 'warn');
        fail++;
        continue;
      }
      // Tarama arası koruma listesi değişmiş olabilir; son söz onun.
      if (isKept(entry)) continue;

      entry.btn.scrollIntoView({ block: 'center' });
      await sleep(200);
      if (state.stopRequested) break;

      const stale = new Set(openDialogs());
      entry.btn.click();

      // Onay düğmesi ile "çıkılamıyor" penceresi aynı beklemede aranıyor:
      // ikincisinde 8 saniye boşuna beklemenin anlamı yok.
      const outcome = await waitFor(() => {
        const confirm = findConfirmButton(stale);
        if (confirm) return { kind: 'confirm', el: confirm };
        const alt = findInNewDialogs(stale, mode === 'block' ? BLOCK_LABELS : SITE_LABELS);
        if (alt && mode !== 'skip') return { kind: mode, el: alt };
        // Yedek kapalıyken bile pencereyi tanı, sonra atla.
        if (alt || findInNewDialogs(stale, mode === 'block' ? SITE_LABELS : BLOCK_LABELS)) {
          return { kind: 'cant' };
        }
        return null;
      }, 8000);

      if (!outcome) {
        // Pencere gecikmeli açılabilir; kapandığını görmeden ilerlemek,
        // bir sonraki satırın onu kendi penceresi sanmasına yol açar.
        const clean = await clearDialogs();
        if (state.stopRequested) break;
        if (!clean) { log(t('logStrayDialog'), 'err'); fail++; break; }
        log(t('logNoDialog', entry.name), 'err');
        fail++;
        continue;
      }

      if (outcome.kind === 'cant') {
        await clearDialogs();
        if (state.stopRequested) break;
        log(t('logCantUnsub', entry.name), 'warn');
        fail++;
        continue;
      }

      if (outcome.kind === 'block') {
        const firstDialog = outcome.el.closest('[role="alertdialog"], [role="dialog"]');
        outcome.el.click();
        // Engelleme çoğu zaman ikinci bir onay ister; ilk pencere hariç ara.
        const second = await waitFor(
          () => findInNewDialogs(stale, BLOCK_LABELS, firstDialog), 3000
        );
        if (second) second.click();
        await waitFor(() => !dialogOpen(), 5000);
        const clean = await clearDialogs();
        if (state.stopRequested) break;
        if (!clean) { log(t('logStrayDialog'), 'err'); fail++; break; }
        log(t('logBlocked', entry.name), 'warn');
        state.selected.delete(id);
        blocked++;
        updateOverlay(handled(), targets.length, entry.name);
        await sleep(delay);
        continue;
      }

      if (outcome.kind === 'site') {
        outcome.el.click();
        await sleep(600);
        await clearDialogs();
        log(t('logSiteOpened', entry.name), 'warn');
        state.selected.delete(id);
        opened++;
        updateOverlay(handled(), targets.length, entry.name);
        // Gmail düğmeyi yeni sekmede açmayıp bu sekmeyi götürdüyse koşum biter.
        if (!onSubsPage()) break;
        if (state.stopRequested) break;
        await sleep(delay);
        continue;
      }

      outcome.el.click();
      if (!(await waitFor(() => !dialogOpen(), 8000))) {
        // Pencere kapanmadı: işlemin tamamlandığını doğrulayamıyoruz.
        // Başarılı saymak, çıkılmamış bir listeyi çıkılmış göstermek olurdu.
        const clean = await clearDialogs();
        if (state.stopRequested) break;
        if (!clean) { log(t('logStrayDialog'), 'err'); fail++; break; }
        log(t('logNotConfirmed', entry.name), 'err');
        fail++;
        continue;
      }

      log(t('logUnsubscribed', entry.name), 'ok');
      state.selected.delete(id);
      ok++;
      updateOverlay(handled(), targets.length, entry.name);
      if (state.stopRequested) break;
      await sleep(delay);
    }

    // İptalde tıklanmış ama henüz açılmamış bir pencere geride kalabilir.
    await clearDialogs();

    // İptalde ayrı bir "bitti" özeti yazmak kafa karıştırır; tek satır yeter.
    if (state.stopRequested) log(t('logCancelled', String(ok)), 'warn');
    else if (blocked || opened) {
      log(t('logSummaryAlt', String(ok), String(blocked), String(opened), String(fail)), 'ok');
    } else log(t('logSummary', String(ok), String(fail)), 'ok');

    state.running = false;
    ui.fallback.disabled = false;
    ui.lang.disabled = false;
    hideOverlay();
    scan();
    render(true);
  }

  /* ---------- kalıcı koruma listesi ---------- */

  async function loadPrefs() {
    try {
      const { keepList = [], fallbackMode, uiLanguage } = await chrome.storage.local.get([
        'keepList',
        'fallbackMode',
        'uiLanguage',
      ]);
      state.keep = new Set(keepList);
      if (FALLBACK_MODES.includes(fallbackMode)) state.fallback = fallbackMode;
      if (isLang(uiLanguage)) state.language = uiLanguage;
    } catch {
      state.keep = new Set();
    }
    // Arayüz kurulmadan önce metinler hazır olmalı.
    await loadMessages(state.language);
  }

  function saveKeep() {
    try {
      chrome.storage.local.set({ keepList: [...state.keep] });
    } catch {}
  }

  function saveFallback() {
    try {
      chrome.storage.local.set({ fallbackMode: state.fallback });
    } catch {}
  }

  function saveLanguage() {
    try {
      chrome.storage.local.set({ uiLanguage: state.language });
    } catch {}
  }

  /* ---------- arayüz ---------- */

  const STYLE = `
  :host { all: initial; }
  * { box-sizing: border-box; font-family: "Google Sans", Roboto, -apple-system, "Segoe UI", sans-serif; }
  .wrap {
    position: fixed; right: 24px; bottom: 24px; width: 380px; max-height: 72vh;
    display: flex; flex-direction: column; z-index: 2147483646;
    background: #fff; color: #1f1f1f; border: 1px solid #dadce0; border-radius: 16px;
    box-shadow: 0 12px 32px rgba(60,64,67,.28); overflow: hidden;
  }
  .wrap.hidden { display: none; }
  header { display: flex; align-items: center; gap: 8px; padding: 16px; border-bottom: 1px solid #e8eaed; }
  header h1 { font-size: 15px; font-weight: 500; margin: 0; flex: 1; letter-spacing: -.1px; }
  .count { font-size: 12px; color: #5f6368; }
  .icon-btn {
    border: 0; background: transparent; cursor: pointer; width: 32px; height: 32px;
    border-radius: 50%; font-size: 18px; line-height: 1; color: #5f6368; transition: background .15s ease;
  }
  .icon-btn:hover { background: #f1f3f4; }
  .bar { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 16px; border-bottom: 1px solid #e8eaed; align-items: center; }
  .btn {
    border: 1px solid #dadce0; background: #fff; color: #1a73e8; cursor: pointer;
    border-radius: 999px; padding: 6px 12px; font-size: 12px; font-weight: 500;
    transition: background .15s ease, box-shadow .15s ease, transform .1s ease;
  }
  .btn:hover { background: #f6faff; }
  .btn:active { transform: scale(.97); }
  .btn:disabled { color: #9aa0a6; cursor: default; background: #fff; }
  .btn.primary { background: #1a73e8; color: #fff; border-color: #1a73e8; padding: 10px 16px; font-size: 13px; width: 100%; }
  .btn.primary:hover { background: #1b66c9; box-shadow: 0 1px 3px rgba(60,64,67,.3); }
  .btn.primary:disabled { background: #e8eaed; border-color: #e8eaed; color: #9aa0a6; }
  .spacer { flex: 1; }
  .delay { display: flex; align-items: center; gap: 4px; font-size: 11px; color: #5f6368; }
  .fb, .lang { display: flex; align-items: center; gap: 4px; font-size: 11px; color: #5f6368; }
  .fb select, .lang select {
    padding: 4px 6px; border: 1px solid #dadce0; border-radius: 8px; font-size: 11px;
    color: #1f1f1f; background: #fff; font-family: inherit; max-width: 150px;
  }
  .delay input { width: 56px; padding: 4px 6px; border: 1px solid #dadce0; border-radius: 8px; font-size: 11px; text-align: right; color: #1f1f1f; background: #fff; }
  ul { list-style: none; margin: 0; padding: 8px 0; overflow-y: auto; flex: 1; }
  li { display: flex; align-items: flex-start; gap: 12px; padding: 8px 16px; }
  li:not(.head):hover { background: #f8f9fa; }
  li.head {
    display: block; position: sticky; top: 0; z-index: 1; background: #fff;
    padding: 12px 16px 4px 16px; font-size: 11px; font-weight: 500; color: #1a73e8; letter-spacing: .8px;
  }
  li.head + li { padding-top: 4px; }
  li.kept { opacity: .55; }
  li input[type=checkbox] { margin-top: 2px; width: 16px; height: 16px; accent-color: #1a73e8; cursor: pointer; }
  .info { flex: 1; min-width: 0; }
  .name { font-size: 13px; line-height: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .meta { font-size: 11px; color: #5f6368; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pin { border: 0; background: transparent; cursor: pointer; font-size: 12px; color: #5f6368; padding: 2px 4px; border-radius: 8px; }
  .pin:hover { background: #e8eaed; }
  .pin.on { color: #188038; font-weight: 500; }
  .empty { padding: 24px 16px; font-size: 13px; color: #5f6368; text-align: center; line-height: 20px; }
  footer { border-top: 1px solid #e8eaed; padding: 16px; display: flex; flex-direction: column; gap: 8px; }
  .log { max-height: 96px; overflow-y: auto; font-size: 11px; line-height: 16px; color: #5f6368; }
  .log .ok { color: #188038; }
  .log .err { color: #d93025; }
  .log .warn { color: #b06000; }
  .credit { display: block; text-align: center; font-size: 10px; letter-spacing: .2px; color: #80868b; text-decoration: none; padding-top: 4px; }
  .credit:hover { color: #1a73e8; text-decoration: underline; }
  .launcher {
    position: fixed; right: 24px; bottom: 24px; z-index: 2147483646; border: 0; border-radius: 999px;
    padding: 12px 20px; cursor: pointer; background: #1a73e8; color: #fff; font-size: 13px; font-weight: 500;
    box-shadow: 0 4px 12px rgba(60,64,67,.3); transition: transform .12s ease, box-shadow .15s ease;
  }
  .launcher:hover { box-shadow: 0 6px 16px rgba(60,64,67,.35); transform: translateY(-1px); }
  .launcher.hidden { display: none; }

  /* --- işlem perdesi --- */
  .overlay {
    position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center; justify-content: center;
    background: rgba(32,33,36,.62); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
    animation: fade .2s ease;
  }
  .overlay.hidden { display: none; }
  @keyframes fade { from { opacity: 0 } to { opacity: 1 } }
  .card {
    width: 360px; max-width: calc(100vw - 48px); background: #fff; color: #1f1f1f;
    border-radius: 24px; padding: 32px; text-align: center;
    box-shadow: 0 24px 64px rgba(0,0,0,.4);
  }
  .spin {
    width: 48px; height: 48px; margin: 0 auto 16px; border-radius: 50%;
    border: 4px solid #e8eaed; border-top-color: #1a73e8; animation: spin 1s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg) } }
  .big { font-size: 32px; font-weight: 500; line-height: 1.1; letter-spacing: -1px; }
  .cap { font-size: 13px; color: #5f6368; margin-top: 4px; }
  .now { font-size: 12px; color: #1f1f1f; margin-top: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .obar { height: 6px; background: #e8eaed; border-radius: 999px; overflow: hidden; margin-top: 8px; }
  .obar i { display: block; height: 100%; width: 0; background: #1a73e8; border-radius: 999px; transition: width .3s ease; }
  .ohint { font-size: 11px; color: #80868b; margin-top: 12px; }
  .ocancel {
    margin-top: 24px; width: 100%; padding: 10px 16px; border-radius: 999px; cursor: pointer;
    border: 1px solid #f3c0bc; background: #fff; color: #d93025; font-size: 13px; font-weight: 500;
    transition: background .15s ease;
  }
  .ocancel:hover { background: #fce8e6; }
  .ocancel:disabled { color: #9aa0a6; border-color: #dadce0; cursor: default; background: #fff; }

  @media (prefers-color-scheme: dark) {
    .wrap, .card { background: #202124; color: #e8eaed; }
    .wrap { border-color: #3c4043; }
    header, .bar, footer { border-color: #3c4043; }
    .btn { background: #202124; border-color: #5f6368; color: #8ab4f8; }
    .btn:hover { background: #28292c; }
    .btn.primary { background: #8ab4f8; color: #202124; border-color: #8ab4f8; }
    .btn.primary:disabled { background: #3c4043; border-color: #3c4043; color: #80868b; }
    li:not(.head):hover { background: #28292c; }
    li.head { background: #202124; color: #8ab4f8; }
    .icon-btn:hover, .pin:hover { background: #3c4043; }
    .delay input, .fb select, .lang select { background: #202124; border-color: #5f6368; color: #e8eaed; }
    .credit:hover { color: #8ab4f8; }
    .spin { border-color: #3c4043; border-top-color: #8ab4f8; }
    .obar { background: #3c4043; }
    .obar i { background: #8ab4f8; }
    .now { color: #e8eaed; }
    .ocancel { background: #202124; border-color: #5f6368; color: #f28b82; }
    .ocancel:hover { background: #2d2224; }
  }`;

  function buildUI() {
    host = document.createElement('div');
    host.id = 'unsubly-host';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>${STYLE}</style>
      <button class="launcher"></button>
      <section class="wrap hidden">
        <header>
          <h1></h1>
          <span class="count"></span>
          <button class="icon-btn refresh">⟳</button>
          <button class="icon-btn close">✕</button>
        </header>
        <div class="bar">
          <button class="btn all"></button>
          <button class="btn none"></button>
          <span class="spacer"></span>
          <label class="delay"><span class="dlabel"></span><input type="number" min="300" step="100" value="1500"><span class="dunit"></span></label>
          <label class="fb"><span class="fblabel"></span><select>
            <option value="skip"></option>
            <option value="block"></option>
            <option value="site"></option>
          </select></label>
          <label class="lang"><span class="langlabel"></span><select class="langsel"></select></label>
        </div>
        <ul></ul>
        <footer>
          <button class="btn primary start"></button>
          <div class="log"></div>
          <a class="credit" href="https://imyigit.com" target="_blank" rel="noopener noreferrer"></a>
        </footer>
      </section>
      <div class="overlay hidden">
        <div class="card">
          <div class="spin"></div>
          <div class="big">0 / 0</div>
          <div class="cap"></div>
          <div class="now"></div>
          <div class="obar"><i></i></div>
          <div class="ohint"></div>
          <button class="ocancel"></button>
        </div>
      </div>`;
    document.documentElement.appendChild(host);

    ui = {
      root,
      launcher: root.querySelector('.launcher'),
      wrap: root.querySelector('.wrap'),
      list: root.querySelector('ul'),
      count: root.querySelector('.count'),
      delay: root.querySelector('.delay input'),
      fallback: root.querySelector('.fb select'),
      lang: root.querySelector('.langsel'),
      start: root.querySelector('.start'),
      log: root.querySelector('.log'),
      overlay: root.querySelector('.overlay'),
      big: root.querySelector('.big'),
      now: root.querySelector('.now'),
      obar: root.querySelector('.obar i'),
      cancel: root.querySelector('.ocancel'),
    };

    // Dil listesi bir kez kurulur; adlar arayüz dilinden bağımsız.
    for (const [code, name] of [['auto', ''], ...LANGS]) {
      const o = document.createElement('option');
      o.value = code;
      o.textContent = name;
      ui.lang.appendChild(o);
    }

    applyLabels();

    ui.launcher.onclick = () => openPanel();
    root.querySelector('.close').onclick = () => {
      ui.wrap.classList.add('hidden');
      ui.launcher.classList.remove('hidden');
    };
    root.querySelector('.refresh').onclick = () => { scan(); render(true); };
    root.querySelector('.all').onclick = () => {
      state.entries.forEach((e) => !isKept(e) && state.selected.add(e.id));
      render(true);
    };
    root.querySelector('.none').onclick = () => { state.selected.clear(); render(true); };
    ui.fallback.onchange = () => {
      state.fallback = FALLBACK_MODES.includes(ui.fallback.value) ? ui.fallback.value : 'skip';
      saveFallback();
    };
    ui.lang.onchange = async () => {
      if (!isLang(ui.lang.value)) return;
      state.language = ui.lang.value;
      saveLanguage();
      await loadMessages(state.language);
      // Metinler değişti: sabitleri yeniden yaz, listeyi yeniden çiz.
      applyLabels();
      render(true);
    };
    ui.start.onclick = runBatch;
    ui.cancel.onclick = () => {
      state.stopRequested = true;
      ui.cancel.disabled = true;
      ui.cancel.textContent = t('overlayCancelling');
    };
  }

  let renderSig = '';

  // Dil değişince yeniden çağrılabilsin diye buildUI'dan ayrıldı.
  function applyLabels() {
    const root = ui.root;
    ui.launcher.textContent = t('launcher');
    root.querySelector('h1').textContent = t('panelTitle');
    root.querySelector('.refresh').title = t('refresh');
    root.querySelector('.close').title = t('close');
    root.querySelector('.all').textContent = t('selectAll');
    root.querySelector('.none').textContent = t('clearSel');
    root.querySelector('.dlabel').textContent = t('delayLabel');
    root.querySelector('.dunit').textContent = t('msUnit');

    root.querySelector('.fblabel').textContent = t('fallbackLabel');
    const opt = (v) => ui.fallback.querySelector(`option[value="${v}"]`);
    opt('skip').textContent = t('fallbackSkip');
    opt('block').textContent = t('fallbackBlock');
    opt('site').textContent = t('fallbackSite');
    ui.fallback.value = state.fallback;
    ui.fallback.title = t('fallbackHint');

    root.querySelector('.langlabel').textContent = t('langLabel');
    const auto = ui.lang.querySelector('option[value="auto"]');
    if (auto) auto.textContent = t('langAuto');
    ui.lang.value = state.language;

    root.querySelector('.credit').textContent = t('credit');
    root.querySelector('.cap').textContent = t('overlayTitle');
    root.querySelector('.ohint').textContent = t('overlayHint');
    ui.cancel.textContent = t('overlayCancel');
  }

  function render(force = false) {
    if (!ui) return;
    const entries = state.entries;

    // Panel açıkken tick() iki saniyede bir tarayıp çiziyor. Liste aynıysa
    // yeniden kurmak kaydırma konumunu ve odağı sıfırlar; sadece değişince çiz.
    const sig = JSON.stringify([
      entries.map((e) => e.id + '\u0000' + e.name + '\u0000' + e.meta),
      [...state.keep].sort(),
      state.running,
      state.language,
    ]);
    if (!force && sig === renderSig) {
      updateStartLabel();
      return;
    }
    renderSig = sig;

    ui.count.textContent = t('countLabel', String(entries.length));
    ui.list.innerHTML = '';

    if (!entries.length) {
      const li = document.createElement('li');
      const box = document.createElement('div');
      box.className = 'empty';
      box.textContent = t('emptyTitle');
      const br = document.createElement('div');
      br.textContent = t('emptyHint');
      box.appendChild(br);
      li.appendChild(box);
      ui.list.appendChild(li);
    }

    let currentLetter = null;
    for (const e of entries) {
      const letter = letterOf(e.name);
      if (letter !== currentLetter) {
        currentLetter = letter;
        const head = document.createElement('li');
        head.className = 'head';
        head.textContent = letter;
        ui.list.appendChild(head);
      }

      const kept = isKept(e);
      const li = document.createElement('li');
      if (kept) li.className = 'kept';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = state.selected.has(e.id) && !kept;
      cb.disabled = kept || state.running;
      cb.onchange = () => {
        cb.checked ? state.selected.add(e.id) : state.selected.delete(e.id);
        updateStartLabel();
      };

      const info = document.createElement('div');
      info.className = 'info';
      const name = document.createElement('div');
      name.className = 'name';
      name.textContent = e.name;
      name.title = e.name;
      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = kept ? t('kept') + ' · ' + e.meta : e.meta;
      info.append(name, meta);

      const pin = document.createElement('button');
      pin.className = 'pin' + (kept ? ' on' : '');
      pin.textContent = kept ? '✓ ' + t('kept') : t('keep');
      pin.title = t('keepTitle');
      pin.onclick = () => {
        if (isKept(e)) for (const k of keepForms(e)) state.keep.delete(k);
        else {
          state.keep.add(e.id);
          state.selected.delete(e.id);
        }
        saveKeep();
        render(true);
      };

      li.append(cb, info, pin);
      ui.list.appendChild(li);
    }

    updateStartLabel();
  }

  function updateStartLabel() {
    const n = [...state.selected].filter((k) => {
      const e = entryById(k);
      return e && !isKept(e);
    }).length;
    ui.start.textContent = n ? t('startN', String(n)) : t('startEmpty');
    ui.start.disabled = !n || state.running;
  }

  /* ---------- işlem perdesi ---------- */

  function showOverlay(total) {
    ui.cancel.disabled = false;
    ui.cancel.textContent = t('overlayCancel');
    updateOverlay(0, total, '');
    ui.overlay.classList.remove('hidden');
  }

  function updateOverlay(done, total, name) {
    ui.big.textContent = done + ' / ' + total;
    ui.now.textContent = name;
    ui.obar.style.width = total ? Math.round((done / total) * 100) + '%' : '0';
  }

  function hideOverlay() {
    ui.overlay.classList.add('hidden');
  }

  function log(msg, kind = '') {
    if (!ui) return;
    const div = document.createElement('div');
    div.className = kind;
    div.textContent = msg;
    ui.log.prepend(div);
    while (ui.log.childElementCount > 200) ui.log.lastElementChild.remove();
  }

  /* ---------- açılış ---------- */

  const onSubsPage = () => /^#sub/.test(location.hash);

  function openPanel() {
    if (!ui) buildUI();
    ui.launcher.classList.add('hidden');
    ui.wrap.classList.remove('hidden');
    scan();
    render(true);
  }

  let timer = null;

  function tick() {
    // Eklenti güncellenip yeniden yüklendiğinde bu betik sayfada asılı kalır
    // ve her chrome.* çağrısı "context invalidated" ile patlar. Sessizce dur.
    if (!chrome.runtime || !chrome.runtime.id) {
      if (timer) clearInterval(timer);
      timer = null;
      return;
    }
    try {
      if (!onSubsPage()) {
        if (ui && !state.running) {
          ui.launcher.classList.add('hidden');
          ui.wrap.classList.add('hidden');
        }
        return;
      }
      if (!ui) buildUI();
      if (state.running) return;
      if (ui.wrap.classList.contains('hidden')) ui.launcher.classList.remove('hidden');
      else { scan(); render(); }
    } catch {
      // Tek bir taramanın patlaması döngüyü bitirmesin.
    }
  }

  // Popup'tan dil değiştirildiğinde açık paneli de çevir.
  async function reloadLanguage() {
    try {
      const { uiLanguage } = await chrome.storage.local.get('uiLanguage');
      if (!isLang(uiLanguage) || uiLanguage === state.language) return;
      state.language = uiLanguage;
      await loadMessages(state.language);
      if (ui) {
        applyLabels();
        render(true);
      }
    } catch {}
  }

  chrome.runtime.onMessage.addListener((msg, _s, send) => {
    if (msg && msg.type === 'open-panel') {
      openPanel();
      send({ ok: true, count: state.entries.length });
    }
    if (msg && msg.type === 'set-language') {
      reloadLanguage();
      send({ ok: true });
    }
    return false; // yanıt eşzamanlı gitti, kanalı açık tutmaya gerek yok
  });

  loadPrefs().then(() => {
    tick();
    window.addEventListener('hashchange', tick);
    timer = setInterval(tick, 2000); // Gmail SPA olduğu için düzenli kontrol
  });
})();
