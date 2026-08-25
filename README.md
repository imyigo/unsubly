# Unsubly — Bulk Unsubscribe for Gmail

<img src="icons/icon128.png" width="96" alt="Unsubly icon">

Gmail's subscription manager unsubscribes **one sender at a time**. Unsubly does the whole
list in one pass — you tick the senders you want gone, and the ones you protect are never
touched.

Chrome extension, Manifest V3. No account, no server, no data collection: everything runs
in your own browser.

![Unsubly](store/screenshots/01-bulk-unsubscribe.png)

## Install (development)

1. Open `chrome://extensions`
2. Turn on **Developer mode** (top right)
3. **Load unpacked** → select this folder

A packaged build for the Chrome Web Store is produced by `npm run zip` (see `store/`).

## Usage

1. Open the **Subscriptions** page in Gmail (`mail.google.com/mail/u/0/#sub`)
2. Click the **Manage subscriptions** button that appears bottom-right
3. Senders are grouped under letter headings, sorted with your locale's alphabet.
   The bold line is the sender name; below it the address and message count.
4. Tick what you want gone. For lists you read, press **keep** — that sender is stored
   permanently and is locked out of every future run.
5. Press **Unsubscribe from N selected**

While it runs, a progress screen dims the page so you don't watch the flicker. It shows
`done / total`, the sender being handled, and a **Cancel** button that stops within a
second, leaving nothing half-done.

**delay (ms)** is the pause between two unsubscribes. Default 1500. Don't go below 1000 —
Gmail starts rate-limiting.

## How it works

Buttons are found by **label and role**, not by absolute XPath: Gmail's DOM tree changes
between sessions and a path like `body/div[29]/…` breaks within days. Detection matches
the union of unsubscribe labels across all 12 supported languages, so it works even when
Gmail's interface language differs from the extension's.

The panel is drawn inside a Shadow DOM so Gmail's CSS cannot leak into it.

Visibility is tested with `Element.checkVisibility()` rather than element size: a freshly
inserted or fading-in dialog still measures 0×0, which made size-based checks miss the
confirmation dialog.

## Languages

English, Türkçe, Deutsch, Español, Français, Italiano, Nederlands, Polski,
Português (BR), Русский, 日本語, Bahasa Indonesia.

Translations live in `_locales/<lang>/messages.json`. Adding a language is a matter of
copying `_locales/en/` and translating the 39 strings — plus adding that language's Gmail
button labels to `UNSUB_LABELS` / `CONFIRM_LABELS` in `content.js`, otherwise detection
won't fire for users running Gmail in it.

## Limits

- Only works for lists Gmail itself offers one-click unsubscribe for. If a sender doesn't
  send a `List-Unsubscribe` header, the row never appears in the list to begin with.
- If the confirmation dialog doesn't open within 8 seconds the row is skipped and logged;
  the run continues.
- Keep the Gmail tab in the foreground while it runs. Chrome throttles timers in
  background tabs, which makes the run crawl (it doesn't stop — it speeds back up when
  you return).
- If Gmail's interface changes, adding the new button text to `UNSUB_LABELS` /
  `CONFIRM_LABELS` in `content.js` is usually the whole fix.

## Layout

```
manifest.json          MV3 manifest, localized via __MSG_*__
content.js             scanning, panel, batch engine
popup.html / popup.js  toolbar popup
_locales/*/            12 languages, 39 strings each
icons/                 16 / 32 / 48 / 128 / 512
store/                 Web Store assets: screenshots, store icon, zip
```

---

Made by [imyigit.com](https://imyigit.com).
