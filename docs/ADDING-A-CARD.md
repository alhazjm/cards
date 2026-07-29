# Adding a card

Adding card 48 is three values and an enum. It should take ten minutes, and nothing
you add can quietly degrade the tiles that already exist — the rules in
[RECIPE.md](./RECIPE.md) are enforced by `src/validate.js`, so a card that breaks the
system fails the check instead of shipping.

This assumes you have never opened the repo before. Clone it, run `npm test` once for
a clean baseline, and work from the repo root; there is nothing to install and there
are no dependencies to fetch. The running example is **Standard Chartered Simply
Cash**, a Singapore card that is not in the catalogue. Every number below is
illustrative — you will sample your own.

## Step 1 — Sample the dominant hue

You need one number from the physical card: its **hue angle** in OKLCH. Not its
lightness, not its saturation. Those are the parts the system throws away, and
throwing them away is what makes the contrast guarantee possible at all.

Any browser will convert for you: open devtools, click a colour swatch to open the
picker, toggle the format until it reads `oklch()`, paste in a hex sampled from the
card, and read the third number. Most desktop pickers and design tools do the same.

- Sample the **dominant field** of the card face — the large area of colour, not the
  logo, not the chip, not a gradient highlight. On a gradient, sample the middle. You
  are choosing the one hue a person would name if asked what colour the card is.
- Hue is an angle, 0–360: 0/360 red-pink, ~90 yellow, ~145 green, ~250 blue, ~300
  violet.
- If the card is black, silver, charcoal or white, the reading is noise — a different
  crop gives a different angle. That is not a problem to solve; it is the signal that
  you are in rule 05 territory and the motif will have to carry the identity.

Say the sample comes back near hue 145.

## Step 2 — Choose the band

Ink (L 0.27–0.34) or Paper (L 0.90–0.97). Ask one question: **is the physical card
closer to dark or to light?**

This is about the card, not about your app. Tiles carry their own surface and both
bands are designed to sit on any page background, so a Paper card on a dark interface
is correct, and a light-themed app does not push cards toward Paper. Overriding the
band to match a theme throws away the strongest cue the system has — it is what stops
two cards of the same hue family from ever being confused.

Mid-tones are the only real judgement call, and most read better as Ink: pulled up
into Paper they stop reading as a coloured card at all, while pulled down into Ink
they stay recognisably themselves.

Simply Cash reads as a light card, so: Paper.

## Step 3 — Compose the base

The base is one `oklch(L C H)` string:

- **L** — inside the band range. Start near the middle (0.30 Ink, 0.95 Paper) and nudge
  only if two cards in the same group need separating.
- **C** — the cap is 0.085. Obviously-coloured cards land around 0.05–0.08,
  near-neutral ones at 0.004–0.02. Do not treat the cap as a target; use whatever
  chroma makes the tile read as the right colour and let the cap stop you.
- **H** — the angle from step 1, copied exactly.

```js
base: 'oklch(0.95 0.05 145)'
```

**The Paper-band colour ceiling.** Violet and blue run out of sRGB before they run out
of chroma budget near the top of the Paper band. `oklch(0.955 0.06 300)` is legal by
rules 01 and 02 but not displayable, and the validator says so:

```
newbank-violet: base is outside sRGB and will be clipped on screen
```

That is a **warning**, not an error — the card still validates and still clears every
floor, because the browser clips it to something it can show. But the colour you get
is not the colour you asked for, and two clipped violets can converge on the same
rendered pixel, which defeats the point of having a hue. The fix is to sit the card at
the band floor: drop L to 0.90–0.91 and the same hue fits inside the gamut. UOB Lady's
and Lady's Solitaire are both there for this reason.

## Step 4 — Choose the motif family

Pick the nearest of the 23 families in `src/motifs.js`. `MOTIF_FAMILIES` carries a
human label for each (`facet` — "Low-poly planes", `rib` — "Vertical ribs", `converge`
— "Converging lines"), which is the fastest way to browse them; `plain` is the
fallback and a legitimate choice.

"Nearest" means nearest in *shape impression* — does the card feel like arcs, or
diagonals, or a scatter of discs — not nearest in colour, because motifs have no
colour. A family is a generic geometric pattern named for what it draws. It is not a
reproduction of, and must not be traced from, any issuer's artwork.

**If the card is achromatic** (chroma ≤ `ACHROMATIC_CHROMA`, 0.02), the family must be
unused by any other achromatic card **in the same band**. Check before you choose:

```js
import { CARDS, ACHROMATIC_CHROMA } from './src/catalog.js';
import { parseOklch } from './src/color.js';

const taken = CARDS
  .filter((c) => c.band === 'paper' && parseOklch(c.base).c <= ACHROMATIC_CHROMA)
  .map((c) => c.motif);

console.log([...new Set(taken)].sort().join(', '));
// blob, bloom, chevron, converge, emboss, facet, guilloche, panel, sheen, wordmark
```

Ten of the 23 families are claimed in each band. Cross-band reuse is fine — band
already separates an Ink card from a Paper one — and chromatic cards may share
families freely. The scarcity applies only where hue has stopped working.

**If the card is a network twin** — one artwork issued on Visa and Amex, say — it is
*supposed* to share a family with its sibling. Register the group in `TWIN_GROUPS` and
give each entry a `twin` field naming it; rule 05 collapses twin groups to one owner
before comparing, so registered twins never collide with themselves. The network goes
in the display name, not in the motif.

Simply Cash at C 0.05 is chromatic, so nothing is constrained. `panel` — a two-tone
split — is close enough.

## Step 5 — Add the record

Add one object to `CARDS` in `src/catalog.js`, inside the block for its group:

```js
{ id: 'sc-simply-cash', name: 'Standard Chartered Simply Cash', issuer: 'Standard Chartered', group: 'Others', band: 'paper', base: 'oklch(0.95 0.05 145)', motif: 'panel' },
```

| Field | Rule |
| --- | --- |
| `id` | Lowercase, hyphenated, unique — duplicates are a validation error. |
| `name` | The display name, spelled the way a person would. |
| `issuer` | Free text. |
| `group` | One of `GROUP_ORDER`: `DBS`, `Citi`, `UOB`, `HSBC`, `OCBC`, `Others`. |
| `band` | `'ink'` or `'paper'`. |
| `base` | The `oklch()` string from step 3. |
| `motif` | A family id from `MOTIFS`. |
| `twin` | Optional; a key in `TWIN_GROUPS`. |

There is no field for a card number and no place to put one. The digit group a tile
displays is a fictional placeholder derived from the `id` (FNV-1a hashed, mod 10000,
zero-padded) by whatever renders the tile; no real card number appears anywhere in
this repository. A new `group` also has to go into `GROUP_ORDER`, which changes display
order for every consumer — prefer `Others` unless you are adding several cards from one
issuer at once.

## Step 6 — Validate and test

```
$ npm run validate

id                         band   base                    motif       worst contrast
-------------------------  -----  ----------------------  ----------  --------------
dbs-live-fresh             ink    oklch(0.30 0.038 16)    brush       8.65:1 faint
…
sc-simply-cash             paper  oklch(0.95 0.05 145)    panel       7.75:1 muted
maybank-xl                 paper  oklch(0.928 0.078 96)   rib         7.16:1 muted

floors: label roles 4.5:1, strong 7:1
worst label role: 6.45:1 (uob-ladys, muted)
worst strong role: 11.99:1 (citi-cash-back-plus)

warnings (1)
  uob-ladys-solitaire: base is outside sRGB and will be clipped on screen

48 cards checked, 0 errors, 1 warning
```

The count reads 48 once your card is in. That one warning is the shipped catalogue's
known sRGB clip and is expected; warnings are deliberately not fatal, errors are — the
run exits non-zero. `node scripts/validate-catalog.mjs sc-simply-cash` checks just your
card, and says so about the one rule a single-card run cannot check.

A failure prints the offending lines. The messages come straight from `validateCard()`
and `validateCatalog()`, so they read identically here and in the test output:

```
$ npm run validate

errors (4)
  sc-simply-cash: rule 01 — L 0.72 is outside the paper band (0.9-0.97)
  sc-simply-cash: detail contrast 3.79:1 is below the 4.5:1 floor
  sc-simply-cash: muted contrast 3.63:1 is below the 4.5:1 floor
  sc-simply-cash: faint contrast 3.63:1 is below the 4.5:1 floor

48 cards checked, 4 errors, 1 warning
```

One mistake, four lines: the band violation is the cause and the three contrast
failures are its consequence. Fix L and all four go away — do not go looking for a
different text colour, because there isn't one, and that is the point of rule 01.

A rule-05 collision reads differently, because it is a property of the set rather than
of your card, and it names owners rather than ids:

```
$ npm run validate

errors (1)
  rule 05 — achromatic ink cards share the "burst" motif: ocbc-90n, newbank-slate

48 cards checked, 1 error, 1 warning
```

`ocbc-90n` is a twin-group key, not a card id — twins collapse to one owner before the
comparison. Fix it by picking a family still free in that band, or, if the new card
genuinely is another network issue of the same artwork, by registering it in
`TWIN_GROUPS` so the share becomes deliberate. The other messages you may meet:

```
sc-simply-cash: rule 02 — chroma 0.12 exceeds the 0.085 ceiling
sc-simply-cash: motif "waves" is not in the library (rule 03)
sc-simply-cash: band must be "ink" or "paper", got "dark"
sc-simply-cash: base must be an oklch() colour, got "#e8f0e4"
duplicate card id "sc-simply-cash"
```

Then run the suite, which re-derives every contrast ratio from `src/color.js` rather
than trusting the validator, and pins the worst measured cases so erosion shows up as
a failure:

```
$ npm test        # abridged
▶ catalogue shape
  ✔ holds exactly 48 cards with unique ids
  ✔ every card carries the four values the system needs
  ✔ group counts match the documented split
▶ the recipe holds across the catalogue
  ✔ validateCatalog reports no errors
  ✔ the only warning is the known Lady’s Solitaire clipping
▶ rule 05 — no two achromatic cards share a motif
  ✔ no collision within a band once twins are collapsed
▶ the contrast guarantee, card by card
  ✔ sc-simply-cash (paper) clears every floor
▶ catalogue-wide headroom
  ✔ the worst label in the catalogue keeps its measured headroom
  ✔ the worst strong in the catalogue keeps its measured headroom
ℹ fail 0
```

Those first and third tests pin exact counts, so adding a card is *supposed* to make
them fail until you update the pinned numbers in `test/catalog.test.js`. That is
deliberate: the catalogue's size can then never change as a side effect of something
else. Both suites green means the card is done — there is no visual review step and no
per-card contrast check, and
[RECIPE.md](./RECIPE.md#why-this-holds-without-per-card-checking) explains why that is
sound.

## Step 7 — Rebuild the global

```
$ npm run build
built dist/cards.global.js — 33 exports, 47569 bytes
```

The export count is the library's public surface and does not move when you add a card;
the byte count does, so expect a slightly larger number than the one above.

`dist/cards.global.js` is generated but **committed**, on purpose. A single-file page
opened over `file://` cannot use `<script type="module" src="…">` — module scripts are
subject to CORS and `file://` origins are opaque — so the classic-script global is the
only thing that works everywhere, and committing it means cloning the repo is enough to
open the page straight from the filesystem. The catalogue is compiled into it, so
skipping this step means the page shows 47 cards while `src/` has 48. Commit the
rebuilt `dist/` alongside the `src/` change.

## Using a card that is not in the catalogue

You may not need any of the above. The catalogue is a starting set, not a requirement:
`cardCssVars()` takes any object with `band`, `base` and `motif`, and never consults
`CARDS`.

```js
import { cardCssVars, validateCard } from '@alhazjm/cards';

const vars = cardCssVars(
  { band: 'ink', base: 'oklch(0.31 0.06 145)', motif: 'contour' },
  { motifStrength: 1.5 }
);

const { ok, errors, warnings } = validateCard(myOwnRecord);
```

An application with its own records — a different market, cards the catalogue does not
cover, a user-defined tile — can keep them in its own storage and use this library
purely as the renderer, while still holding them to the same rules. Rule 05 is the one
thing that does not travel, because it is a property of a whole set: run
`validateCatalog([...CARDS, ...myRecords])` if your records sit alongside the shipped
ones, or over your own array if they replace them.

The case for upstreaming anyway is that the catalogue is the shared reference — a card
added here is one every consumer gets, already validated and contrast-checked.

---

Back to [RECIPE.md](./RECIPE.md) for why each rule exists, or the
[README](../README.md) for the API and the motif library.

Card and issuer names are trademarks of their respective owners and appear only to
identify which product a tile represents. No issuer logo, wordmark or artwork appears
in this repository, and the colours here are muted derivations of a general hue
impression, not brand-colour specifications — see [TRADEMARKS.md](../TRADEMARKS.md).
