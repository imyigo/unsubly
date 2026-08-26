/* Gmail'in abonelik sayfasını ve eklentinin gördüğü chrome.* yüzeyini taklit eder.
 * Amaç content.js'i gerçek Chrome'da, gerçek DOM üzerinde uçtan uca koşturmak. */
(() => {
  'use strict';

  location.hash = '#sub';

  /* ---------- chrome.* stub ---------- */

  // Gerçek İngilizce mesaj dosyası senkron gerekiyor; XHR ile yükle.
  const req = new XMLHttpRequest();
  req.open('GET', '../_locales/en/messages.json', false);
  req.send(null);
  const MESSAGES = JSON.parse(req.responseText);

  window.__missingKeys = new Set();

  const storage = { keepList: ['Legacy Kept Sender'] }; // 1.1.0 biçimi kayıt

  window.chrome = {
    i18n: {
      getUILanguage: () => 'en',
      getMessage(key, subs) {
        const entry = MESSAGES[key];
        if (!entry) { window.__missingKeys.add(key); return ''; }
        let out = entry.message;
        const ph = entry.placeholders || {};
        for (const [name, def] of Object.entries(ph)) {
          const idx = parseInt(String(def.content).slice(1), 10) - 1;
          out = out.split('$' + name + '$').join((subs || [])[idx] ?? '');
        }
        return out;
      },
    },
    storage: {
      local: {
        // Gerçek API dizi, nesne, tek anahtar ve null kabul ediyor; taklit de
        // etmeli, yoksa üründeki doğru çağrı burada sessizce boş dönüyor.
        get(query) {
          let keys;
          let defaults = {};
          if (query === null || query === undefined) keys = Object.keys(storage);
          else if (typeof query === 'string') keys = [query];
          else if (Array.isArray(query)) keys = query;
          else { keys = Object.keys(query); defaults = query; }
          const out = {};
          for (const k of keys) out[k] = k in storage ? storage[k] : defaults[k];
          return Promise.resolve(out);
        },
        set(obj) { Object.assign(storage, obj); return Promise.resolve(); },
      },
    },
    runtime: {
      id: 'harness',
      // Eklenti içinde locales/ paketin köküne göre çözülür; koşum test/ altında.
      getURL: (p) => '../' + p,
      onMessage: { addListener: (fn) => { window.__onMessage = fn; } },
    },
  };
  window.__storage = storage;

  /* ---------- satırlar ---------- */

  // behaviour: 'ok' | 'no-dialog' | 'stuck' | 'cant'
  //   'cant' = Gmail tek tıkla çıkamıyor; onay yerine "göndereni engelle" ve
  //   "web sitesine git" sunuyor.
  const SENDERS = [
    { name: 'Acme News', email: 'acme@news.example.com', count: 128, behaviour: 'ok' },
    { name: 'Beta Digest', email: 'beta@digest.example.com', count: 12, behaviour: 'ok' },
    { name: 'Çınar Bülten', email: 'cinar@bulten.example.com', count: 5, behaviour: 'ok' },
    { name: 'Duplicate Co', email: 'dup-a@example.com', count: 3, behaviour: 'ok' },
    { name: 'Duplicate Co', email: 'dup-b@example.com', count: 7, behaviour: 'ok' },
    { name: 'Legacy Kept Sender', email: 'legacy@example.com', count: 2, behaviour: 'ok' },
    { name: 'No Dialog Ltd', email: 'nodialog@example.com', count: 9, behaviour: 'no-dialog' },
    { name: 'Stuck Dialog Inc', email: 'stuck@example.com', count: 4, behaviour: 'stuck' },
    { name: 'Zenith Media', email: 'zenith@example.com', count: 61, behaviour: 'cant' },
    { name: 'Zephyr Press', email: 'zephyr@example.com', count: 17, behaviour: 'cant' },
    { name: 'Zodiac Club', email: 'zodiac@example.com', count: 90, behaviour: 'cant' },
  ];

  window.__clicked = [];   // gerçekten basılan "Unsubscribe" düğmeleri
  window.__removed = [];   // onaylanıp listeden düşen gönderenler
  window.__blocked = [];   // "göndereni engelle" akışı tamamlananlar
  window.__sited = [];     // "web sitesine git" düğmesine basılanlar

  const tbody = document.getElementById('rows');
  for (const s of SENDERS) {
    const tr = document.createElement('tr');
    tr.innerHTML =
      '<td><div class="avatar"></div></td>' +
      '<td class="name"></td><td class="mail"></td><td class="count"></td>' +
      '<td><button class="unsub">Unsubscribe</button></td>';
    tr.querySelector('.avatar').textContent = s.name.charAt(0);
    tr.querySelector('.name').textContent = s.name;
    tr.querySelector('.mail').textContent = s.email;
    tr.querySelector('.count').textContent = String(s.count);
    tr.querySelector('.unsub').addEventListener('click', () => {
      window.__clicked.push(s.email);
      if (s.behaviour === 'no-dialog') return;      // onay penceresi hiç açılmaz
      const open = s.behaviour === 'cant' ? openCantDialog : openDialog;
      setTimeout(() => open(s, tr), 250);            // Gmail'de de anlık değil
    });
    tbody.appendChild(tr);
  }

  function openDialog(s, tr) {
    const dlg = document.createElement('div');
    dlg.className = 'dlg';
    dlg.setAttribute('role', 'alertdialog');
    dlg.innerHTML =
      '<div class="box"><p></p>' +
      '<button class="confirm">Unsubscribe from list</button>' +
      '<button class="cancel">Cancel</button></div>';
    dlg.querySelector('p').textContent = 'Unsubscribe from ' + s.name + '?';
    dlg.querySelector('.confirm').addEventListener('click', () => {
      if (s.behaviour === 'stuck') return;           // onaylanır ama pencere kapanmaz
      window.__removed.push(s.email);
      tr.remove();
      dlg.remove();
    });
    dlg.querySelector('.cancel').addEventListener('click', () => dlg.remove());
    document.body.appendChild(dlg);
  }

  /* Tek tıkla çıkılamayan gönderenin penceresi. Gövde metni bilerek uzun ve
   * içinde "unsubscribe" geçiyor: metin kabı düğme sanılıp tıklanmamalı. */
  function openCantDialog(s) {
    const dlg = document.createElement('div');
    dlg.className = 'dlg';
    dlg.setAttribute('role', 'alertdialog');
    dlg.innerHTML =
      '<div class="box"><div class="body" jsaction="unsub.explain"></div>' +
      '<button class="blockbtn">Block sender</button>' +
      '<button class="sitebtn">Go to website</button>' +
      '<button class="cancel">Cancel</button></div>';
    dlg.querySelector('.body').textContent =
      'Gmail cannot unsubscribe you from this sender automatically. To stop these ' +
      'emails you can unsubscribe on the sender\'s own website, or block the sender.';

    dlg.querySelector('.blockbtn').addEventListener('click', () => {
      dlg.remove();
      setTimeout(() => openBlockConfirm(s), 200); // Gmail ikinci onay ister
    });
    dlg.querySelector('.sitebtn').addEventListener('click', () => {
      window.__sited.push(s.email); // gerçekte yeni sekme açılır
      dlg.remove();
    });
    dlg.querySelector('.cancel').addEventListener('click', () => dlg.remove());
    document.body.appendChild(dlg);
  }

  function openBlockConfirm(s) {
    const dlg = document.createElement('div');
    dlg.className = 'dlg';
    dlg.setAttribute('role', 'alertdialog');
    dlg.innerHTML =
      '<div class="box"><p></p>' +
      '<button class="blockconfirm">Block</button>' +
      '<button class="cancel">Cancel</button></div>';
    dlg.querySelector('p').textContent = 'Block ' + s.name + '?';
    dlg.querySelector('.blockconfirm').addEventListener('click', () => {
      window.__blocked.push(s.email);
      dlg.remove();
    });
    dlg.querySelector('.cancel').addEventListener('click', () => dlg.remove());
    document.body.appendChild(dlg);
  }

  document.body.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    for (const d of document.querySelectorAll('.dlg')) d.remove();
  });

  /* ---------- mutlak XPath yemi ----------
   * 1.1.0'daki son çare yol /html/body/div[29]/div[2]/div/div[2]/div[2] idi.
   * Oraya tıklanabilir bir yem koyup, bir daha asla tıklanmadığını doğruluyoruz. */
  window.__decoyClicked = false;
  for (let i = 0; i < 30; i++) {
    const d = document.createElement('div');
    d.className = 'decoy';
    if (i === 28) {
      d.innerHTML = '<div></div><div><div><div></div><div id="decoy">DECOY</div></div></div>';
      d.querySelector('#decoy').addEventListener('click', () => { window.__decoyClicked = true; });
    }
    document.body.appendChild(d);
  }
})();
