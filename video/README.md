# Unsubly promo video

Remotion source for the 30-second promo, and for the Chrome Web Store promo tiles.
Everything is drawn in React from the extension's own palette (`src/unsubly/theme.ts`) —
no screen recording, so the visuals stay correct when the UI changes.

## Commands

```
npm i
npm run dev                                    # Remotion studio
npx remotion render UnsublyPromo out/unsubly-promo.mp4
npx remotion still PromoMarquee ../store/promo-marquee-1400x560.png
npx remotion still PromoSmall   ../store/promo-small-440x280.png
npm run lint                                   # eslint + tsc
```

## Compositions

| id | size | what |
|---|---|---|
| `UnsublyPromo` | 1920×1080, 894f @30fps | the full 30-second promo |
| `S1Pain` … `S8Outro` | 1920×1080 | individual scenes, for previewing one at a time |
| `PromoMarquee` | 1400×560 | Web Store marquee tile |
| `PromoSmall` | 440×280 | Web Store small promo tile |

## Scenes

| # | id | beat |
|---|---|---|
| 1 | `S1Pain` | Gmail makes you click 40 times |
| 2 | `S2Meet` | Meet Unsubly |
| 3 | `S3Protect` | protect the lists you actually read |
| 4 | `S4Select` | tick what goes |
| 5 | `S5Run` | the progress screen |
| 6 | `S6Cancel` | cancel stops it within a second |
| 7 | `S7Done` | 38 gone, 2 kept |
| 8 | `S8Outro` | logo, claims, imyigit.com |

Scene lengths and the cross-fade live in `src/Composition.tsx`; `TOTAL` is derived from
them, so changing a duration doesn't need any other edit.

## Layout

```
src/unsubly/theme.ts    palette, font, the sample sender list
src/unsubly/Stage.tsx   gradient backdrop, title + subtitle, panel holder
src/unsubly/Gmail.tsx   mock Subscriptions page and confirmation dialog
src/unsubly/Panel.tsx   replica of the extension panel (380px, same as the real one)
src/unsubly/Overlay.tsx the progress curtain
src/unsubly/Cursor.tsx  the pointer that moves and clicks
src/scenes/*.tsx        one file per beat
src/promo/Tiles.tsx     Web Store tiles
```

The sender list is shared, so the same names and counts appear in the Gmail window, in the
panel and on the tiles. `Panel.tsx` exports `contentY()` — scenes use it to line the cursor
up with a row instead of hard-coding pixel offsets.
