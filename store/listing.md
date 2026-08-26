# Chrome Web Store listing

Ready-to-paste answers for the submission form, plus the asset inventory.
Language of this listing: **English – en**.

## Assets

| file | size | slot |
|---|---|---|
| `store-icon-128.png` | 128×128 | store icon |
| `promo-small-440x280.png` | 440×280 | small promo tile (required) |
| `promo-marquee-1400x560.png` | 1400×560 | marquee tile (needed for featuring) |
| `screenshots/01…05` | 1280×800 | screenshots (up to 5, at least one required) |
| `promo-1280x800.png` | 1280×800 | the marquee artwork at screenshot size — usable as a screenshot, or as a title card |
| `../video/out/unsubly-promo.mp4` | 1920×1080, 30s | upload to YouTube, link as the promo video |

Every screenshot and promo image is a 24-bit PNG with **no alpha channel**, which is what
the store requires. Regenerate them with:

```
cd video
npx remotion still 01-bulk-unsubscribe ../store/screenshots/01-bulk-unsubscribe.png
```

The panel drawn in these images is the real 380px panel, and its text is read from the
extension's own `locales/*.json`, so the screenshots cannot drift from what the product
actually says. Re-render them whenever the panel changes.

---

## Product details

**Title and summary** come from the package (`_locales/en/messages.json`) and are already
correct — nothing to type:

    Unsubly — Bulk Unsubscribe for Gmail
    Unsubscribe from many Gmail mailing lists at once. You pick what goes; the lists you
    keep are never touched.

### Description (limit 16,000)

    Gmail's subscription manager unsubscribes one sender at a time. Open the row, press
    unsubscribe, confirm, wait for the dialog to close, repeat. Forty newsletters means
    forty rounds of that.

    Unsubly does the whole list in one pass. Open Gmail's Subscriptions page, press
    "Manage subscriptions", tick the senders you want gone, and press the button once.

    WHAT YOU GET

    • A list you can actually read — senders grouped under letter headings and sorted with
      your locale's alphabet, each with its address and message count, so you can decide
      without opening anything.

    • Protection that holds — press "keep" on a sender and it is locked out of every future
      run, permanently. Protection is stored by email address, not by display name, so it
      still holds when a sender renames itself or when two lists share a name.

    • A calm progress screen — one screen showing done/total and the sender being handled,
      instead of forty dialogs flashing past. Adjustable delay between senders so Gmail
      does not rate-limit you.

    • Cancel that means cancel — it stops within about a second and leaves nothing
      half-finished.

    • Honest reporting — a sender counts as unsubscribed only once its confirmation dialog
      actually completes. Anything uncertain is listed as skipped, never quietly counted as
      done.

    • A plan for the stubborn ones — some senders do not offer one-click unsubscribe at
      all, and Gmail offers to block them or open their website instead. Choose once what
      should happen to those: skip them, block the sender, or open the sender's own
      unsubscribe page. Blocked and redirected senders are counted separately from real
      unsubscribes.

    • Your language — English, Türkçe, Deutsch, Español, Français, Italiano, Nederlands,
      Polski, Português (BR), Русский, 日本語, Bahasa Indonesia. It follows your browser by
      default, and a language picker lets you override that. It also recognises Gmail's own
      buttons in all twelve, so it still works when Gmail's interface language differs from
      yours.

    PRIVATE BY DESIGN

    No account. No server. No analytics. No network requests of any kind. Unsubly makes no
    connection to anything, including to us — everything happens inside your own browser,
    on the Gmail tab you already have open.

    It asks for exactly one permission (storage, to remember the senders you protected) and
    access to mail.google.com, where the feature lives. It does not read, send, delete or
    modify your email, and it never touches any page other than Gmail's Subscriptions view.

    Free and open source under the MIT licence.

    ONE LIMITATION, STATED UP FRONT

    Unsubly can only unsubscribe from lists Gmail itself offers one-click unsubscribe for.
    Senders that do not send a List-Unsubscribe header never appear on the Subscriptions
    page to begin with, so they cannot appear in Unsubly either.

    Keep the Gmail tab in the foreground while a run is going. Chrome throttles timers in
    background tabs, which makes the run crawl — it does not stop, and it speeds back up
    when you return.

### Category

**Workflow & Planning.** (*Communication* is the reasonable alternative if you would rather
sit next to the other Gmail extensions.)

---

## Single purpose (limit 1,000)

    Unsubly has one purpose: bulk unsubscribing from mailing lists on Gmail's Subscriptions
    page.

    Gmail's own subscription manager handles one sender per interaction — open the row,
    press unsubscribe, confirm. Unsubly adds a panel to that same page that lets the user
    select many senders at once, then carries out Gmail's own unsubscribe flow for each one
    in turn.

    Every feature serves that single purpose: the sorted sender list, the protected-sender
    list that locks chosen senders out of runs, the delay between actions, the progress
    screen and cancel button, and the setting for what to do when Gmail cannot unsubscribe
    from a given sender.

    The extension runs only on mail.google.com and does not read, send, delete or modify
    email.

---

## Permission justifications

### storage (limit 1,000)

    "storage" keeps three small values on the user's own device through
    chrome.storage.local:

    1. The protected-sender list — the addresses the user marked "keep", so those senders
       stay excluded from every future run. This is the extension's core safety feature.
       Bulk unsubscribing cannot be undone, so the list of senders never to touch has to
       survive between sessions rather than being rebuilt from memory each time.
    2. The chosen interface language.
    3. What should happen when Gmail cannot unsubscribe from a sender (skip, block, or open
       the sender's site).

    Nothing else is stored. Nothing stored is transmitted anywhere — the extension makes no
    network requests at all. Uninstalling removes the data.

### Host permission — https://mail.google.com/* (limit 1,000)

    The entire feature lives on Gmail's Subscriptions page, so the content script needs
    access to that host in order to:

    • read the sender rows Gmail has already rendered on that page (display name, address,
      message count) so it can present the user a list to choose from;
    • draw its own panel on the page, isolated in a Shadow DOM;
    • press Gmail's own "Unsubscribe" button and the confirmation dialog that follows, for
      each sender the user selected.

    No other host is requested. The extension does not use the Gmail API, does not touch
    the user's Google account or credentials, and does not read, send, delete or modify
    email. It only operates controls Gmail already displays on that one page, inside the
    user's existing session, and only for senders the user explicitly ticked.

### Remote code

Answer: **"Hayır, Uzak kod iznini kullanmıyorum" / No, I am not using remote code.**

Every line of JavaScript is inside the package. There are no external `<script>` tags, no
modules pointing at external files, no `eval()`, and no `new Function()`. The only files
fetched at runtime are the extension's own bundled translation files (`locales/*.json`),
which are data, not code. `tools/check.js` fails the build if any non-imyigit.com,
non-mail.google.com URL or an `eval(` appears in the source.

---

## Data usage

**Tick nothing** in the data-type list, and tick all three declarations at the bottom.

Unsubly transmits nothing off the device. It reads sender names and addresses that Gmail
has already drawn on the page, holds them in page memory for the duration of the panel, and
writes only the user's own protected-sender list to local extension storage. No data
reaches us or any third party, because none is gathered and there is no server to gather it
to.

The three declarations are all true and should be checked:

- does not sell or transfer user data to third parties outside approved use cases
- does not use or transfer user data for purposes unrelated to the item's single purpose
- does not use or transfer user data to determine creditworthiness or for lending purposes

### Privacy policy

Required field. Publish `PRIVACY.md` at a public URL and paste that URL here.

---

## Before submitting

- [ ] `npm run zip` — checks and tests pass, `store/unsubly-v<version>.zip` written
- [ ] privacy policy hosted at a public URL, pasted into the form
- [ ] category selected
- [ ] small promo tile (440×280) uploaded — required
- [ ] promo video uploaded to YouTube and linked
- [ ] screenshots reviewed for anything account-specific
