# Privacy Policy — Unsubly

_Last updated: 26 August 2026_

Published at: `https://<user>.github.io/unsubly/privacy.html` — see `docs/privacy.html`.

Unsubly does not collect, transmit, or sell any data. There is no account, no server, and no
analytics. Everything the extension does happens inside your own browser, on the Gmail tab you
already have open.

## What the extension can access

Unsubly runs only on `https://mail.google.com/*`, and only on Gmail's **Subscriptions** view.
There it reads the sender names, sender addresses and message counts that Gmail has already
drawn on the page, so it can show you a list to pick from. That reading happens in page memory
and is never sent anywhere.

## What is stored

Three small values, in Chrome's local extension storage (`chrome.storage.local`):

- **Your protected-sender list** — the addresses you marked with **keep**, so they stay locked
  out of every future run.
- **Your chosen interface language.**
- **What should happen when Gmail cannot unsubscribe from a sender** — skip it, block the
  sender, or open the sender's own site.

These stay on your device. They are not synced to any server by Unsubly. If you have Chrome
profile sync enabled, Chrome may replicate local extension data across your own devices under
Google's terms; Unsubly neither requests nor controls that. Removing the extension deletes the
data.

## What is not stored

Message contents, subjects, attachments, your email address, your Google account details,
browsing history, and anything at all about senders you did not explicitly protect — none of it
is stored, logged, or transmitted.

## Permissions and why

- `storage` — to remember the three values listed above.
- Host access to `https://mail.google.com/*` — to draw the panel on the Subscriptions page and
  press Gmail's own unsubscribe buttons for you.

No other permissions are requested. The extension loads no remote code and makes no network
requests of its own. It does not use the Gmail API and never touches your Google account
credentials — it only operates controls Gmail already shows, inside your existing session, and
only for senders you explicitly selected.

## Blocking a sender

If you choose the **block sender** option, Unsubly presses Gmail's own "Block sender" control
for you. The block is created and held by Gmail, not by Unsubly; the extension does not create
filters or rules of its own, and stores nothing about it.

## Third parties

There are none. No data is shared with anyone, because none is gathered.

## Changes

If this policy ever changes, the updated version will be published on the page above with a new
date at the top.

## Contact

Questions: [imyigit.com](https://imyigit.com)
