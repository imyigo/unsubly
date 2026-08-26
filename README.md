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

A packaged build for the Chrome Web Store is produced by:

```
npm run zip
```

which runs the static checks and the test suite first, then writes
`store/unsubly-v<version>.zip` containing only the files the extension needs.

## Usage

1. Open the **Subscriptions** page in Gmail (`mail.google.com/mail/u/0/#sub`)
2. Click the **Manage subscriptions** button that appears bottom-right
3. Senders are grouped under letter headings, sorted with your locale's alphabet.
   The bold line is the sender name; below it the address and message count.
4. Tick what you want gone. For lists you read, press **keep** — that sender is stored
   permanently, by address, and is locked out of every future run.
5. Press **Unsubscribe from N selected**

Not every sender offers one-click unsubscribe. For those, Gmail refuses to unsubscribe you
and offers two other doors instead: block the sender, or open the sender's own website.
The **if it can't unsubscribe** dropdown decides which one Unsubly takes:

- **skip** (default) — leave the sender alone and log it, so you can deal with it yourself.
- **block sender** — press Gmail's *Block sender*, including the second confirmation it
  asks for. Their mail goes to spam from then on; you are not unsubscribed, so undoing it
  means unblocking in Gmail's settings.
- **open sender's site** — press Gmail's *Go to website*, which opens the sender's own
  unsubscribe page. One tab per sender, so pick a small selection for this one.

The choice is remembered, applies to the whole run, and is locked while a run is going.
Whatever the mode, senders you pressed **keep** on are never touched.

Next to it is the **language** picker — see [Languages](#languages).

While it runs, a progress screen dims the page so you don't watch the flicker. It shows
`done / total`, the sender being handled, and a **Cancel** button that stops within a
second, leaving nothing half-done.

**delay (ms)** is the pause between two unsubscribes. Default 1500. Don't go below 1000 —
Gmail starts rate-limiting.

## How it works

Buttons are found by **label and role**, never by position. Gmail's DOM tree changes
between sessions, so a path like `body/div[29]/…` breaks within days — and in a flow that
presses confirm buttons for you, guessing at a position means clicking something unknown.
If no button matches a known label, the row is skipped instead. Detection matches the
union of unsubscribe labels across all 12 supported languages, so it works even when
Gmail's interface language differs from the extension's.

A sender's identity is its **address**, not its display name. Two lists can share a name,
and a name can change between runs; the protected-sender list would silently lapse if it
were keyed on one. Lists protected under 1.1.0 (which stored names) are still recognised.

Each row only ever confirms **its own** dialog: the dialogs already open when the row's
button is pressed are recorded and excluded, and a run refuses to start while one is
hanging around. Otherwise a dialog left over from a cancelled run gets confirmed against
the next sender in the queue.

A row counts as done only when its confirmation dialog actually closes. If it doesn't, the
row is reported as skipped — claiming success for a list you may still be subscribed to is
worse than admitting the uncertainty. Blocked senders and senders sent to their own site
are counted and reported separately, never folded into the unsubscribed total.

Buttons are matched by text with a length cap. Gmail's "can't unsubscribe" dialog explains
itself in a paragraph containing the word *unsubscribe*; without the cap that paragraph's
container matched the confirm search, and the run pressed a block of text instead of a
button.

The panel is drawn inside a Shadow DOM so Gmail's CSS cannot leak into it. It is rebuilt
only when the underlying list actually changes — the page is re-scanned every two seconds,
and redrawing every time would throw away your scroll position mid-read.

Visibility is tested with `Element.checkVisibility()` rather than element size: a freshly
inserted or fading-in dialog still measures 0×0, which made size-based checks miss the
confirmation dialog.

## Languages

English, Türkçe, Deutsch, Español, Français, Italiano, Nederlands, Polski,
Português (BR), Русский, 日本語, Bahasa Indonesia.

By default the extension follows the browser's own language, which is what `chrome.i18n`
gives you and what most extensions do. That is not always what you want — a Chrome running
in Turkish gives you a Turkish extension even if you would rather read it in English — so
there is a **language** picker, in the panel and in the toolbar popup. It offers
*Automatic (browser)* plus the twelve languages under their own names, remembers the
choice, and applies it to both surfaces at once: switching in the popup retranslates an
open panel through a `set-language` message.

`chrome.i18n` cannot be pointed at a different language at runtime, so an explicit choice
is served by loading the strings ourselves:

```
_locales/<lang>/messages.json    source of truth; Chrome reads it for the automatic mode,
                                 for the manifest's name and description, and for the
                                 store listing
locales/<lang>.json              generated flat copy with placeholders resolved to $1, $2
```

The second directory exists because names starting with `_` are reserved and cannot be
declared web-accessible, so a content script cannot fetch `_locales/` itself. `npm run
locales` regenerates it, and `tools/check.js` refuses to package a stale copy. If a key is
missing from a chosen language, `t()` falls back to `chrome.i18n`, so the worst case is one
string in the browser's language rather than a blank label.

Adding a language means copying `_locales/en/`, translating the 52 strings, adding it to
`LANGS` in both `content.js` and `popup.js` (the check enforces that the two lists match),
and running `npm run locales` — plus adding that language's Gmail button labels to
`UNSUB_LABELS` / `CONFIRM_LABELS` / `BLOCK_LABELS` / `SITE_LABELS` in `content.js`,
otherwise detection won't fire for users running Gmail in it.

## Limits

- Only works for lists Gmail itself offers one-click unsubscribe for. If a sender doesn't
  send a `List-Unsubscribe` header, the row never appears in the list to begin with.
- If the confirmation dialog doesn't open within 8 seconds, or opens but never closes, the
  row is skipped and logged; the run continues.
- Blocking is Gmail's own block, not an unsubscribe. It stops the mail reaching your inbox
  but leaves you on the sender's list.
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
_locales/*/            12 languages, 52 strings each — source of truth
locales/*.json         generated flat copies, loaded when a language is picked
tools/build-locales.js generates locales/ from _locales/
icons/                 16 / 32 / 48 / 128 / 512
tools/check.js         manifest, permission and translation checks
tools/pack.js          Web Store zip
test/                  mock Gmail + end-to-end suite, and a popup preview
store/                 Web Store assets: screenshots, promo tiles, icon, zip
video/                 Remotion source for the promo video
```

## Tests

```
npm test
```

`tools/check.js` verifies the manifest, refuses any permission beyond `storage`, rejects
remote URLs and debug leftovers, and checks that every translation key used by the code
exists in all 12 languages with matching placeholders.

`test/` then runs the content script end to end in headless Chrome against a mock
Subscriptions page — sender rows, a confirmation dialog that opens on a delay, one sender
whose dialog never opens, one whose dialog never closes, three that offer *Block sender* /
*Go to website* instead of a confirmation, two senders sharing a display name, and a decoy
planted at the old absolute XPath. It asserts what a bulk unsubscriber has to get right:
protected senders are never clicked, only genuinely confirmed rows are reported as done,
each fallback mode does exactly its own thing and nothing else, cancel stops within a
second, and the panel doesn't rebuild itself under your cursor. It also switches the
interface to Turkish and back, checking that placeholders are filled from the chosen
language and that the preference survives.

`test/popup-harness.html` renders the real `popup.html` and `popup.js` in an iframe against
a stubbed `chrome.*`, for looking at the popup without loading the extension.

The suite needs real (or virtual) time to pass. `test/run.js` uses Chrome's
`--virtual-time-budget`, so it is immune; opening `test/harness.html` in a normal tab works
too, but only while that tab is in the foreground — a hidden tab throttles `setTimeout` to
roughly once a minute and every timing assertion falls over.

## Privacy

No account, no server, no analytics, no network requests. The only thing stored is your
protected-sender list, in local extension storage. See [PRIVACY.md](PRIVACY.md).

## License

[MIT](LICENSE).

---

Made by [imyigit.com](https://imyigit.com).
