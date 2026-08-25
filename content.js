/* Unsubly — Gmail toplu abonelik iptali (içerik betiği)
 * Abonelik yöneticisindeki listeleri tarar, kullanıcıya seçim paneli sunar,
 * seçilenler için sırayla "Abonelikten çık" -> onay akışını yürütür.
 * Arayüz metinleri chrome.i18n üzerinden gelir (_locales/).
 */
(() => {
  'use strict';
  if (window.__unsublyLoaded) return;
  window.__unsublyLoaded = true;

  const t = (key, ...subs) =>
    chrome.i18n.getMessage(key, subs.length ? subs.map(String) : undefined) || key;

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

  // Kullanıcının verdiği mutlak XPath — yalnızca son çare yedeği.
  const XPATH_FALLBACK_CONFIRM = '/html/body/div[29]/div[2]/div/div[2]/div[2]';

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Türkçe alfabe sırası. Varsayılan (variant) duyarlılık şart: 'base' olsaydı
  // C ile Ç eşit sayılır, harf başlıkları C/Ç/C diye tekrar ederdi.
  const collator = new Intl.Collator(undefined, { numeric: true });

  // Başlık harfi: yerele göre büyütme (tr'de i>İ). Harf değilse '#' grubuna düşer.
  const letterOf = (name) => {
    const c = (name || '').trim().charAt(0);
    return /\p{L}/u.test(c) ? c.toLocaleUpperCase() : '#';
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

  const byXPath = (path) => {
    try {
      return document.evaluate(path, document, null, 9, null).singleNodeValue;
    } catch {
      return null;
    }
  };

  // İç içe eşleşmelerden en derindekini seçer (kapsayıcı div yerine gerçek buton).
  const innermost = (els) =>
    els.filter((e) => !els.some((o) => o !== e && e.contains(o)));

  /* ---------- durum ---------- */

  const state = {
    entries: [], // { key, name, meta, row, btn }
    selected: new Set(),
    keep: new Set(), // kalıcı koruma listesi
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
      const n = (seen.get(name) || 0) + 1;
      seen.set(name, n);
      entries.push({ key: n > 1 ? name + ' #' + n : name, name, meta, row, btn });
    }

    entries.sort((a, b) => collator.compare(a.name, b.name));
    state.entries = entries;

    const keys = new Set(entries.map((e) => e.key));
    for (const k of [...state.selected]) if (!keys.has(k)) state.selected.delete(k);
    return entries;
  }

  // Satırlar kaybolunca "Ad #2" gibi anahtarlar kayabilir; isimle de dene.
  const entryByKey = (key) =>
    state.entries.find((e) => e.key === key) ||
    state.entries.find((e) => e.name === key.replace(/ #\d+$/, ''));

  /* ---------- onay penceresi ---------- */

  function findConfirmButton() {
    const dialogs = [
      ...document.querySelectorAll('[role="alertdialog"], [role="dialog"]'),
    ].filter((d) => isVisible(d) && !inPanel(d));

    for (const d of dialogs) {
      const matches = [...d.querySelectorAll('button, [role="button"], [jsaction]')]
        .filter((el) => isVisible(el))
        .filter((el) => {
          const l = labelOf(el);
          return l && CONFIRM_LABELS.some((x) => l.includes(x));
        });
      const best = innermost(matches)[0];
      if (best) return best;
    }

    const fb = byXPath(XPATH_FALLBACK_CONFIRM);
    return fb && isVisible(fb) && !inPanel(fb) ? fb : null;
  }

  const dialogOpen = () =>
    [...document.querySelectorAll('[role="alertdialog"], [role="dialog"]')].some(
      (d) => isVisible(d) && !inPanel(d)
    );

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

  /* ---------- toplu işlem ---------- */

  async function runBatch() {
    if (state.running) return;
    const order = new Map(state.entries.map((e, i) => [e.key, i]));
    const targets = [...state.selected]
      .filter((k) => !state.keep.has(k))
      .sort((a, b) => (order.get(a) ?? 1e9) - (order.get(b) ?? 1e9));

    if (!targets.length) {
      log(t('logNoSelection'), 'warn');
      return;
    }

    state.running = true;
    state.stopRequested = false;
    const delay = Math.max(300, parseInt(ui.delay.value, 10) || 1500);
    let ok = 0;
    let fail = 0;

    showOverlay(targets.length);
    render();

    for (let i = 0; i < targets.length; i++) {
      if (state.stopRequested) break;
      const key = targets[i];
      updateOverlay(ok + fail, targets.length, key);

      scan();
      const entry = entryByKey(key);
      if (!entry || !entry.btn.isConnected) {
        log(t('logRowMissing', key), 'warn');
        fail++;
        continue;
      }

      entry.btn.scrollIntoView({ block: 'center' });
      await sleep(200);
      if (state.stopRequested) break;
      entry.btn.click();

      const confirmBtn = await waitFor(findConfirmButton, 8000);
      if (!confirmBtn) {
        pressEscape();
        await sleep(400);
        if (state.stopRequested) break;
        log(t('logNoDialog', key), 'err');
        fail++;
        continue;
      }

      confirmBtn.click();
      if (!(await waitFor(() => !dialogOpen(), 8000))) {
        pressEscape();
        await sleep(400);
      }

      log(t('logUnsubscribed', key), 'ok');
      state.selected.delete(key);
      ok++;
      updateOverlay(ok + fail, targets.length, key);
      if (state.stopRequested) break;
      await sleep(delay);
    }

    // İptalde ayrı bir "bitti" özeti yazmak kafa karıştırır; tek satır yeter.
    if (state.stopRequested) log(t('logCancelled', String(ok)), 'warn');
    else log(t('logSummary', String(ok), String(fail)), 'ok');

    state.running = false;
    hideOverlay();
    scan();
    render();
  }

  /* ---------- kalıcı koruma listesi ---------- */

  async function loadKeep() {
    try {
      const { keepList = [] } = await chrome.storage.local.get('keepList');
      state.keep = new Set(keepList);
    } catch {
      state.keep = new Set();
    }
  }

  function saveKeep() {
    try {
      chrome.storage.local.set({ keepList: [...state.keep] });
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
    .delay input { background: #202124; border-color: #5f6368; color: #e8eaed; }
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
      start: root.querySelector('.start'),
      log: root.querySelector('.log'),
      overlay: root.querySelector('.overlay'),
      big: root.querySelector('.big'),
      now: root.querySelector('.now'),
      obar: root.querySelector('.obar i'),
      cancel: root.querySelector('.ocancel'),
    };

    // Sabit metinler
    ui.launcher.textContent = t('launcher');
    root.querySelector('h1').textContent = t('panelTitle');
    root.querySelector('.refresh').title = t('refresh');
    root.querySelector('.close').title = t('close');
    root.querySelector('.all').textContent = t('selectAll');
    root.querySelector('.none').textContent = t('clearSel');
    root.querySelector('.dlabel').textContent = t('delayLabel');
    root.querySelector('.dunit').textContent = t('msUnit');
    root.querySelector('.credit').textContent = t('credit');
    root.querySelector('.cap').textContent = t('overlayTitle');
    root.querySelector('.ohint').textContent = t('overlayHint');
    ui.cancel.textContent = t('overlayCancel');

    ui.launcher.onclick = () => openPanel();
    root.querySelector('.close').onclick = () => {
      ui.wrap.classList.add('hidden');
      ui.launcher.classList.remove('hidden');
    };
    root.querySelector('.refresh').onclick = () => { scan(); render(); };
    root.querySelector('.all').onclick = () => {
      state.entries.forEach((e) => !state.keep.has(e.key) && state.selected.add(e.key));
      render();
    };
    root.querySelector('.none').onclick = () => { state.selected.clear(); render(); };
    ui.start.onclick = runBatch;
    ui.cancel.onclick = () => {
      state.stopRequested = true;
      ui.cancel.disabled = true;
      ui.cancel.textContent = t('overlayCancelling');
    };
  }

  function render() {
    if (!ui) return;
    const entries = state.entries;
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

      const kept = state.keep.has(e.key);
      const li = document.createElement('li');
      if (kept) li.className = 'kept';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = state.selected.has(e.key) && !kept;
      cb.disabled = kept || state.running;
      cb.onchange = () => {
        cb.checked ? state.selected.add(e.key) : state.selected.delete(e.key);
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
        if (state.keep.has(e.key)) state.keep.delete(e.key);
        else { state.keep.add(e.key); state.selected.delete(e.key); }
        saveKeep();
        render();
      };

      li.append(cb, info, pin);
      ui.list.appendChild(li);
    }

    updateStartLabel();
  }

  function updateStartLabel() {
    const n = [...state.selected].filter((k) => !state.keep.has(k)).length;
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
    render();
  }

  function tick() {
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
  }

  chrome.runtime.onMessage.addListener((msg, _s, send) => {
    if (msg && msg.type === 'open-panel') {
      openPanel();
      send({ ok: true, count: state.entries.length });
    }
    return true;
  });

  loadKeep().then(() => {
    tick();
    window.addEventListener('hashchange', tick);
    setInterval(tick, 2000); // Gmail SPA olduğu için düzenli kontrol
  });
})();
