const SUBS_URL = 'https://mail.google.com/mail/u/0/#sub';
const status = document.getElementById('status');
const langSel = document.getElementById('lang');

// Diller kendi adlarıyla yazılır; bunlar arayüz dilinden bağımsızdır.
// content.js'teki liste ile aynı olmalı — tools/check.js bunu doğruluyor.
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

// Seçili dilin metinleri. null ise chrome.i18n, yani tarayıcının dili geçerli.
let messages = null;

const t = (k, ...s) => {
  const own = messages && messages[k];
  if (own) return own.replace(/\$(\d+)/g, (_, i) => String(s[i - 1] ?? ''));
  return chrome.i18n.getMessage(k, s.length ? s.map(String) : undefined) || k;
};

async function loadMessages(lang) {
  if (lang === 'auto') {
    messages = null;
    return;
  }
  try {
    const res = await fetch(chrome.runtime.getURL('locales/' + lang + '.json'));
    if (!res.ok) throw new Error(String(res.status));
    messages = await res.json();
  } catch {
    messages = null; // okunamazsa tarayıcı diline düş
  }
}

function applyLabels() {
  for (const el of document.querySelectorAll('[data-i18n]')) {
    el.textContent = t(el.dataset.i18n);
  }
  const auto = langSel.querySelector('option[value="auto"]');
  if (auto) auto.textContent = t('langAuto');
  document.documentElement.lang =
    messages && langSel.value !== 'auto' ? langSel.value.replace('_', '-') : chrome.i18n.getUILanguage();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Gmail bir SPA: adres çubuğu #sub'a geçtikten sonra abonelik listesi hâlâ
// birkaç yüz milisaniye sonra çiziliyor. Tek deneme ya içerik betiğini henüz
// yüklenmemiş bulup "hazır değil" diyordu ya da boş listeyi 0 diye gösteriyordu.
async function openPanel(tabId, tries) {
  let last = null;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await chrome.tabs.sendMessage(tabId, { type: 'open-panel' });
      if (res) {
        last = res;
        if (res.count > 0) return res;
      }
    } catch {
      // içerik betiği henüz ayakta değil
    }
    await sleep(250);
  }
  return last;
}

document.getElementById('open').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  const onGmail = (tab.url || '').startsWith('https://mail.google.com/');
  if (!onGmail) {
    // Kullanıcının açık sayfasını kaçırmamak için yeni sekmede aç.
    await chrome.tabs.create({ url: SUBS_URL });
    status.textContent = t('popupOpenedNew');
    return;
  }

  const navigated = !/#sub/.test(tab.url || '');
  if (navigated) await chrome.tabs.update(tab.id, { url: SUBS_URL });

  const res = await openPanel(tab.id, navigated ? 20 : 6);
  if (!res) {
    status.textContent = t('popupNotReady');
    return;
  }
  status.textContent = t('popupFound', res.count);
  window.close();
});

langSel.addEventListener('change', async () => {
  if (!isLang(langSel.value)) return;
  try {
    await chrome.storage.local.set({ uiLanguage: langSel.value });
  } catch {}
  await loadMessages(langSel.value);
  applyLabels();
  // Açık Gmail sekmesindeki panel de yeni dile geçsin.
  try {
    const tabs = await chrome.tabs.query({ url: 'https://mail.google.com/*' });
    for (const tab of tabs) chrome.tabs.sendMessage(tab.id, { type: 'set-language' }).catch(() => {});
  } catch {}
});

(async () => {
  for (const [code, name] of [['auto', ''], ...LANGS]) {
    const o = document.createElement('option');
    o.value = code;
    o.textContent = name;
    langSel.appendChild(o);
  }
  let stored = 'auto';
  try {
    const { uiLanguage } = await chrome.storage.local.get('uiLanguage');
    if (isLang(uiLanguage)) stored = uiLanguage;
  } catch {}
  langSel.value = stored;
  await loadMessages(stored);
  applyLabels();
})();
