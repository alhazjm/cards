# Integration

How to adopt these tiles in an app that already draws card tiles of its own.

The advice is generic; one real app grounds it. That app is **Kevin**, a
personal expense PWA — a single `index.html` with an inline `<style>` and
`<script>`, no framework, no bundler, no npm, no build step, served static —
whose card records come from Supabase (`card_id`, `display_name`,
`payment_method_pattern`, `cycle_start_day`, `min_spend_bonus`, `bonus_cap`;
`select("*")` at pwa/index.html:1256). Citations are to that file at
`origin/main`, read 2026-07-29; it lives in another repository and nothing here
modifies it.

---

## 1. What this replaces

A hand-authored table decides how each tile looks:

```js
// pwa/index.html:461
const LIVERY = {
  "uob-pref": { bg:"radial-gradient(140% 120% at 20% 0%, #10559E 0%, #0A3B7C 55%, #072B5C 100%)",
                ink:"#EFF5FC", mut:"#8FB2D8", track:"rgba(255,255,255,.28)", darkFace:true },
  // … four more
};
const LIVERY_DEFAULT = { bg:"linear-gradient(150deg,#F5F7F9,#E7EAEF)", … };
```

**It covers five cards** (:461–472); everything else falls to `LIVERY_DEFAULT`
(:473), so a sixth and a seventh card are the same grey rectangle. **Every new
card is an art task** — five hand-tuned values, including a `darkFace` boolean
whose only job is deciding whether a meter fills white or accent (:902).

**There is no contrast guarantee.** `lv.mut` drives the last-4, the cycle line
and the note (:941, :943, :945). Measured with this library's own
`contrastRatio()` against each stop of each livery's own gradient:

| livery | secondary | contrast across its own gradient stops |
| --- | --- | --- |
| `uob-pref` | `#8FB2D8` | 3.38 → 4.94 → 6.31 |
| `uob-one` | `#8A929C` | 2.93 → 2.56 |
| `dbs-yuu` | `#8FA0C8` | 5.27 → 6.60 → 7.13 |
| `dbs-vantage` | `#B39F7E` | 4.20 → 5.62 → 6.71 |
| `hsbc-revo` | `#98A0AA` | 2.64 → 2.32 |
| `LIVERY_DEFAULT` | `#8A929C` | 2.93 → 2.61 |

Five of six fail the 4.5:1 AA floor on their own background, and one of those
five is what every unlisted card gets. Note *where*: `uob-pref` and
`dbs-vantage` are radial gradients anchored at `20% 0%`, so the lightest stop —
the failing one — is the corner the text sits in. The one that passes, passes
by luck.

The library describes a card instead of drawing it: a band, an OKLCH base at
capped chroma, one motif family name. 47 are described and
`validateCatalog(CARDS)` is green for all of them. Contrast is a property of the
band, not the card, so it holds for card 48 without re-measuring — worst label
role 6.45:1 against a 4.5:1 floor, worst `strong` role 11.99:1 against 7:1.

---

## 2. Choosing how to depend on it

**Recommended — vendor the two built files.** Copy `dist/cards.global.js` (sets
`window.MutedCardSystem`, 33 exports) and `css/cards.css` into the app and
commit them: no CORS, no network hop, no runtime third party, works over
`file://` and inside a service-worker cache. Kevin is installable via
`manifest.webmanifest` and registers no service worker at this commit —
vendoring keeps that door open.

- **git submodule** — links history, but adds a checkout step to every clone and
  deploy, and is awkward for container builds that `COPY` specific paths.
- **npm dependency** — right the day the app gains a bundler, pointless before
  it: nothing resolves a bare specifier at runtime.
- **CDN** — a runtime third party and a network hop, in an app whose point is
  working offline. Not recommended for a PWA.

```sh
#!/bin/sh
# pwa/vendor/sync-cards.sh — refresh the vendored copy.
set -eu
SRC="${1:?usage: sync-cards.sh /path/to/cards-checkout}"
DEST=$(cd "$(dirname "$0")" && pwd)
# dist/ is generated and committed upstream; rebuild first so a local edit to
# src/ cannot be silently left out of what gets vendored.
( cd "$SRC" && npm run build >/dev/null && npm test >/dev/null )
cp "$SRC/dist/cards.global.js" "$DEST/cards.global.js"
cp "$SRC/css/cards.css"        "$DEST/cards.css"
( cd "$SRC" && git rev-parse HEAD ) > "$DEST/CARDS_COMMIT"
```

`CARDS_COMMIT` answers "which version is this app running", and
`git log <commit>..HEAD` upstream is the changelog. Both built files open with a
version banner, so a file read alone still says what it is. An app that must
stay literally one file pastes them into the inline `<style>` and `<script>`,
banners intact, and the script becomes a copy-paste checklist.

---

## 3. Mapping app records to catalogue entries

`resolveCard(query)` takes an id or a display name. Ids match exactly; names are
folded (case, punctuation, apostrophes) then matched by longest containment, so
an app's own spelling usually lands without help. All five livery keys resolve:

| `card_id` | `resolveCard()` | how |
| --- | --- | --- |
| `uob-pref` | `uob-preferred` | name fallback |
| `uob-one` | `uob-one` | exact id |
| `dbs-yuu` | `dbs-yuu-amex` | **ambiguous — pin it** |
| `dbs-vantage` | `dbs-vantage` | exact id |
| `hsbc-revo` | `hsbc-revolution` | name fallback |

`dbs-yuu` is the one to watch. The catalogue carries the Amex and the Visa as a
registered twin pair (`TWIN_GROUPS['dbs-yuu']`) sharing a motif on purpose, and
`'dbs-yuu'` sits inside both folded names equally — longest-match cannot
separate them and returns whichever comes first in `CARDS`. Arbitrary, not a
choice. Pin it:

```js
const MCS = window.MutedCardSystem;   // vendored global build

// Ids the app spells more loosely than the catalogue, or that are genuinely
// ambiguous. Keep it small: a growing map means the two id sets have drifted.
const CARD_ID_OVERRIDES = {
  'dbs-yuu': 'dbs-yuu-visa',   // twin pair; pin to the card actually held
};

function liveryFor(row) {
  const q = CARD_ID_OVERRIDES[row.card_id] || row.card_id;
  return MCS.resolveCard(q) || MCS.resolveCard(row.display_name);
}
```

No unknown-card branch is needed: `cardCssVars(null)` normalises to the Paper
band with the `plain` motif — quiet, but still inside the contrast guarantee,
which is more than `LIVERY_DEFAULT` offers. Pass an explicit
`{ band, base, motif }` for a different house default.

The digit group stays the app's; Kevin already parses one out of
`payment_method_pattern` (:937). The synthetic FNV-1a last-4 in this repo's
gallery is fictional, derived from the card id, and exists only so the gallery
has something plausible to typeset — no real card number appears anywhere here.

---

## 4. Composing your own content on a tile

The shipped tile renders two things: the card name and a digit group. Anything
else — a figure, a caption, a meter, a badge — is the app's content, and the
library's job is to hand it colours already known-safe on that surface.

That is what the last five custom properties are for. `cardCssVars()` returns
twelve; the stylesheet uses `--mc-t-title` and `--mc-t-detail`, and emits
`--mc-t-strong`, `--mc-t-muted`, `--mc-t-faint`, `--mc-bar-track` and
`--mc-bar-fill` unconditionally while using none of them, so an app extending
the tile never has to reach back into the JS or guess.

```html
<div class="mc-card__body">
  <div class="mc-card__name">UOB Preferred</div>
  <div class="app-figure">1,284.50</div>
  <div class="app-bar"><i style="width:62%"></i></div>
  <div class="mc-card__last4">•••• 0886</div>
</div>
```

```css
/* Colours come from the tile; sizes are yours. */
.app-figure { font: 650 21px/1 var(--mc-font); color: var(--mc-t-strong) }  /* 7:1 */
.app-cap    { font-size: 10px; color: var(--mc-t-muted) }
.app-bar    { height: 4px; border-radius: 99px; background: var(--mc-bar-track) }
.app-bar > i{ display: block; height: 100%; border-radius: 99px;
              background: var(--mc-bar-fill) }
```

Using the variables is the point. The wash guarantees the pixels behind the text
column are the flat base and nothing else, so a token that clears its floor on
one Ink card clears it on every Ink card, at any motif strength. Write
`color: #8A929C` there instead and you have opted out — now it is on you to
measure that value against 47 backgrounds, which is section 1.

`.mc-card__body` is a column flex with `justify-content: space-between`, so a
third child spreads between the name and the digits; wrap the pair in your own
element to keep them together. `--mc-font` defaults to Instrument Sans over a
system stack, which Kevin already loads (:17).

---

## 5. Before/after markup

```js
// before — pwa/index.html:938
`<div class="card ${sel?"sel":""}" data-card="${c.card_id}"
   style="background:${lv.bg};color:${lv.ink}">
   <div class="top"><span class="cn">${c.display_name}</span>
     <span class="num" style="color:${lv.mut}">${last4}</span></div> … </div>`

// after
`<article class="mc-card ${sel?"sel":""}" data-card="${c.card_id}"
   style="${MCS.cardCssText(liveryFor(c))}">
   <div class="mc-card__crest" aria-hidden="true"></div>
   <div class="mc-card__wash" aria-hidden="true"></div>
   <div class="mc-card__body">
     <div class="mc-card__name">${c.display_name}</div> …
     <div class="mc-card__last4">•••• ${last4}</div>
   </div></article>`
```

The decorative layers must stay `aria-hidden` and must stay **before** the body —
the body is the only layer painted above the wash. `role="button"` and
`tabindex="0"` carry over unchanged.

| app class (:175–185) | becomes |
| --- | --- |
| `.card` radius, `overflow`, `box-shadow`, `padding` | the `.mc-card` rule; tune via `--mc-radius`, `--mc-padding` |
| `.card .cn` | `.mc-card__name` — capped at `--mc-text-column` (74%, the wash's end stop) and ellipsised past it, so a long name can never reach live motif |
| `.card .num` | `.mc-card__last4` |
| `.card .meter` / `.meter i` colours | `var(--mc-bar-track)` / `var(--mc-bar-fill)` |
| per-tile `style="background:…;color:…"` | one `cardCssText()` call |

That deletes `LIVERY` and `LIVERY_DEFAULT` (:461–474), the `darkFace` boolean
and the `mfill` line that reads it (:902) — fill colour now comes from the band.
`.card.sel` (:177) stays: it is app state, not livery, as does `min-width:0`.

One change to weigh: `.card` is content-sized today, whereas `.mc-card` fixes
`aspect-ratio: 1.586` — the ID-1 ratio, which is what makes a tile carrying only
a name and four digits read as a card. In a two-up grid that becomes a fixed
height, and taller content is clipped by `overflow: hidden`. Trim what goes on
the tile, or override `--mc-aspect` — supported, but a tile far off the card
ratio stops reading as a card.

If you do go content-height, add the crest fade as well:

```css
.card { --mc-aspect: auto; --mc-crest-fade: 72%; }
```

Since v1.1 the crest box is pinned to its own designed proportion
(`--mc-crest-aspect`, `0.698` = `44% × 1.586`) rather than stretched to the
tile, because each motif is painted once across that box with percentage
geometry — so a taller box stretched the artwork with it, most visibly for the
ring-based families. `--mc-crest-fade` only says where the now-shorter crest
should fade out. You do **not** need to restate `mask-image` to get this; if you
are copying the mask, you are working around a missing knob and it should be
reported instead.

---

## 6. One thing to decide before adopting

Kevin flips its whole palette between themes (:22–44, `applyTheme` at :447), but
its card faces do not — the livery colours are literal hex, identical in both.
This library keeps that, and not by omission: a band is a property of the
physical card, so a Paper card stays light on a midnight background and an Ink
card stays dark on a light one. There is no band-switch option, and adding one
would be a fork of the technique rather than a config flag, because the contrast
tokens are defined per band.

So, as a question rather than an instruction: is tiles-do-not-follow-the-theme
still what you want? If yes, adopting changes nothing here. If no, decide before
migrating — it is not a setting you can flip afterwards.

---

## 7. Framework apps

With the stylesheet, use `cardCssVars()`. Every key starts with `--`, and React
sets custom properties through `style.setProperty`, so the object goes straight
into a `style` prop:

```jsx
import { resolveCard, cardCssVars } from '@alhazjm/cards';
import '@alhazjm/cards/css';

export function CardTile({ cardId, name, last4, children }) {
  const entry = resolveCard(cardId);        // null normalises to Paper + plain
  return (
    <article className="mc-card" style={cardCssVars(entry)}>
      <div className="mc-card__crest" aria-hidden="true" />
      <div className="mc-card__wash" aria-hidden="true" />
      <div className="mc-card__body">
        <div className="mc-card__name">{name}</div>
        {children}
        <div className="mc-card__last4">•••• {last4}</div>
      </div>
    </article>
  );
}
```

Without a stylesheet, `cardStyles(entry)` returns
`{ band, base, tokens, root, crest, wash, content }` — one CSS *text* string per
layer plus the raw token set for content you add. Vue and Svelte bind a style
string directly, as in `<div style={s.crest} aria-hidden="true"></div>`.

Two caveats. React's `style` prop takes an object, not CSS text, so use
`cardCssVars()` there; splitting `cardStyles()`' strings on `;` and `:` yields
hyphenated keys like `background-image` that React silently drops. And
`cardStyles()` supplies colours and layer geometry only, no type scale —
deliberately, since colour is what the guarantee covers and size is what apps
change.

---

## Trademarks

Not affiliated with, endorsed by, or sponsored by any card issuer or payment
network. Card and issuer names are trademarks of their owners and appear only to
identify which product a tile represents. No issuer logo, wordmark, artwork,
photograph or traced vector is reproduced anywhere in this repository, and no
motif is derived from a specific piece of card art. The colours are muted
derivations of a general hue impression, not brand-colour specifications, and
must not be used as such. See [TRADEMARKS.md](../TRADEMARKS.md).
