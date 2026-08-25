const SUBS_URL = 'https://mail.google.com/mail/u/0/#sub';
const status = document.getElementById('status');
const t = (k, ...s) => chrome.i18n.getMessage(k, s.length ? s.map(String) : undefined) || k;

for (const el of document.querySelectorAll('[data-i18n]')) {
  el.textContent = t(el.dataset.i18n);
}
document.documentElement.lang = chrome.i18n.getUILanguage();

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
  if (!/#sub/.test(tab.url || '')) {
    await chrome.tabs.update(tab.id, { url: SUBS_URL });
  }

  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'open-panel' });
    status.textContent = res ? t('popupFound', res.count) : '';
    window.close();
  } catch {
    status.textContent = t('popupNotReady');
  }
});
