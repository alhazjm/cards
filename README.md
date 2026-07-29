# The Muted Card System

A CSS technique for drawing card tiles that stay recognisable without fighting the text on top of them, plus a library of 23 pure-CSS motif families built with it.

23 families · 47 example cards · 0 dependencies · no build step · MIT

## The problem

Card art is made to be seen alone, at arm's length, held in one hand. That is a completely different job from sitting in a list, twelve tiles to a screen, with text on it. Put a name on a real card face and the name loses: the art was designed to be the loudest thing in the frame and it wins every time.

The obvious fix — strip the art, draw grey rectangles — destroys the reason you were showing a card at all. Every tile becomes identical and the reader has to fall back on reading the label, which is exactly the work the picture was supposed to save.

The resolution is that recognition and interference are carried by different channels. **Hue angle and motif shape** are what the eye recognises. **Lightness and saturation** are what fight text. So keep the first two and throw the other two away: snap every card into one of two narrow lightness bands, clamp chroma, and repaint the motif as lightness only. What survives is enough to tell 47 cards apart at a glance; what was discarded is the part that was never doing the identifying.

## The technique

Five rules. They are the transferable part of this repo — none of them is about credit cards, and the same five will mute anything that has to carry text: playlist covers, product thumbnails, team avatars, repository tiles.

### 01 — Band the lightness

Two bands, and never a third. **Ink** sits at L 0.27–0.34, **Paper** at L 0.90–0.97. Nothing lands in between. A mid-tone surface is the one place where neither white nor near-black text is comfortably safe, so the system refuses to have any; `BAND_RANGES` is enforced by the validator, and a card outside its band is an error, not a warning. The band is a property of the card, not of the page it is on — a Paper tile on a dark app is correct, because tiles bring their own surface.

### 02 — Keep hue, cap chroma

Copy the hue angle exactly. Clamp chroma to **≤ 0.085** (`MAX_CHROMA`). Hue is the cheap, high-bandwidth identity cue; chroma is what turns a surface into a competitor for attention. Maybank XL is still unmistakably yellow at C 0.078 — it just stops shouting. The cap is a ceiling, not a target: near-neutral cards sit at 0.004–0.02 and are none the worse for it.

### 03 — Motif as lightness only

Every motif is painted white-on-Ink or near-black-on-Paper at low base alpha — 18 authored values spanning 3–11%, with most of the marks that carry a family's shape inside 4–9% — scaled by a strength control clamped to [0, 1.8]. At the shipped 1.5 default that renders 4.5–16.5%; at the 1.8 ceiling, at most 19.8%. No motif carries colour, so no motif can threaten type. This is enforced by construction: every alpha in the library derives from the same clamped strength multiplier — the twenty-two gradient families through a single colour helper inside `motifImage()`, `chevron` through the `stroke-opacity` of its stroked SVG — and there is no code path in the library that emits a saturated or a fully-opaque motif mark.

### 04 — Crest the motif, wash the column

The motif occupies the trailing **44%** of the tile, masked so it fades in from the right and down from the top. Then a **left-column wash** in the tile's *own base colour* is laid over the whole tile: flat from 0 to 50%, gone by 74%.

That wash is what makes the contrast guarantee cheap. The pixels behind every glyph are the base colour and nothing else, at any motif strength — so contrast can be measured once against a flat base rather than re-measured per card, per motif, per strength setting. The wash fades to the base at zero alpha and never to the `transparent` keyword, which is transparent *black* and drags a grey fringe through the middle of the tile.

### 05 — Motif disambiguates the achromatics

Over half the set — 25 of the 47 — is black, silver, charcoal or a near-neutral navy, where a sampled hue angle is noise: a different crop gives a different answer. For those cards the motif is the only cue left, so **no two achromatic cards in the same band may share a motif family**. `ACHROMATIC_CHROMA` (0.02) draws the line and `validateCatalog()` enforces it across the whole set. Chromatic cards may share families freely, and cross-band reuse is always fine, because the band is already the largest separation the system has. The deliberate exception: **network twins** — one artwork issued across several networks — share a motif family on purpose, because giving them different motifs would be a lie about the cards.

## The motif library

![The 23 motif families, each rendered as a rounded swatch over the muted base colour it is most often used with, captioned with what it draws and which cards use it. Top row: low-poly planes, hard diagonals, concentric arcs, engraved fine line, disc cluster, zigzag, topographic rings. Second row: vertical ribs, painted sweep, soft scatter, concentric spiral, embossed relief, oversized glyph mass, light rays. Third row: ornamental lace, dot lattice, dotted wave field, soft colour swirl, metallic sweep, converging lines, dotted outline. Last row: two-tone split, plain black.](docs/motif-library.png)

*Generated from the library itself with `npm run shot` — it cannot drift from the code it documents. The [live sheet](https://alhazjm.github.io/cards/) is the current version, with a strength slider and the generated CSS for each family behind a copy button.*

23 families, all pure CSS. Twenty-two are built entirely from `linear-gradient`, `radial-gradient`, `conic-gradient` and their `repeating-` variants; one — `chevron` — needs an inline SVG data URL, because a stroked polyline has no gradient equivalent. There are no image files and no font files in this repository.

`motifImage(kind, band, strength = 1.5)` returns a `background-image` value. It builds one colour helper first — white on Ink, `rgb(15,20,32)` on Paper — multiplies each mark's base alpha by the clamped strength, and interpolates it into the gradient stack; `chevron`, having no gradient stop to colour, applies the same clamped multiplier to its SVG's `stroke-opacity` instead. `motifSize(kind)` returns the matching `background-size`; only `dotgrid` (`11px 11px`) and `chevron` (`22px 15px`) genuinely tile, everything else is drawn once across the crest box. An unknown `kind` falls back to `plain` rather than throwing.

| id | What it draws | Band shown in |
| --- | --- | --- |
| `facet` | Low-poly planes | Ink |
| `crossplane` | Hard diagonals | Ink |
| `ripple` | Concentric arcs | Ink |
| `guilloche` | Engraved fine line | Ink |
| `blob` | Disc cluster | Paper |
| `chevron` | Zigzag | Paper |
| `contour` | Topographic rings | Ink |
| `rib` | Vertical ribs | Paper |
| `brush` | Painted sweep | Ink |
| `bloom` | Soft scatter | Paper |
| `spiral` | Concentric spiral | Paper |
| `emboss` | Embossed relief | Paper |
| `wordmark` | Oversized glyph mass | Paper |
| `burst` | Light rays | Ink |
| `lace` | Ornamental lace | Ink |
| `dotgrid` | Dot lattice | Ink |
| `wave` | Dotted wave field | Ink |
| `swirl` | Soft colour swirl | Ink |
| `sheen` | Metallic sweep | Ink |
| `converge` | Converging lines | Paper |
| `dotline` | Dotted outline | Ink |
| `panel` | Two-tone split | Paper |
| `plain` | Plain black | Ink |

The band column is only where a family is *shown* on the reference sheet; every family works in either band. Names describe geometry, not provenance — see [Not affiliated](#not-affiliated).

One family, all the way through:

```js
motifImage('panel', 'paper', 1.5);
// linear-gradient(180deg,transparent 0 56%,rgba(15,20,32,0.135) 56%)

motifSize('panel');
// 'auto'
```

`panel` has one mark at base alpha 0.09. At the 1.5 default that is 0.135 — near-black at 13.5% over a Paper base, and only in the trailing 44%, and only where the crest mask has faded in. That is the whole family. Push the strength to its 1.8 ceiling and that mark is 16.2% — the library's loudest, `brush` at 11%, tops out at 19.8% — and the text is still safe either way, because rule 04 means the text column never has any of it underneath.

## Contrast, by construction

The argument is short. Rule 01 confines the base colour to a narrow lightness range. Rule 04 washes the text column flat in that same base. Therefore the pixels behind a glyph are always the base colour, and one fixed set of text colours per band clears AA on every card — not because each card was checked, but because there is nothing else it could be sitting on.

Measured across all 47 example cards (`npm run validate` re-derives these):

| | Worst case | Floor |
| --- | --- | --- |
| Label roles | **6.45:1** — `uob-ladys`, muted/faint | 4.5:1 |
| `strong` role | **11.99:1** — `citi-cash-back-plus` | 7:1 |

The five text roles, all exported by `tokensFor(band)` and all emitted as custom properties on every tile:

| Role | Floor | Intended use |
| --- | --- | --- |
| `title` | 4.5:1 | The card name. The one piece of text the shipped tile requires. |
| `detail` | 4.5:1 | Secondary identity — the digit group on the shipped tile. |
| `strong` | **7:1** | A headline you add. Held higher because large numerals set at low contrast are the most common failure in this kind of interface. |
| `muted` | 4.5:1 | A supporting line. |
| `faint` | 4.5:1 | The quietest text still held to AA. Nothing goes below it. |

`npm test` enforces this: the suite re-derives every ratio from `src/color.js` — OKLCH to sRGB via Ottosson's OKLab matrices, alpha-composite, WCAG 2.x — rather than trusting the validator's own arithmetic.

One honest caveat. `validateCatalog(CARDS).ok` is `true` with exactly **one warning**: `uob-ladys-solitaire`'s base is outside sRGB and gets clipped on screen. Violet and blue run out of gamut near the top of the Paper band, so the requested colour is not quite the colour you get. It is a warning rather than an error because the clipped result still clears every floor; the fix, when it matters, is to sit the card at the band floor instead.

## The examples

The 47-card catalogue is evidence that the method scales, not the product. A record is the entire design of a tile:

```js
{ id: 'dbs-live-fresh', name: 'DBS Live Fresh', issuer: 'DBS',
  group: 'DBS', band: 'ink', base: 'oklch(0.30 0.038 16)', motif: 'brush' }
```

Six groups: **DBS 11 · Citi 7 · UOB 14 · HSBC 5 · OCBC 8 · Others 2**. `cardsByGroup()` returns them in `GROUP_ORDER`.

`resolveCard(query)` takes an id or a display name. Name matching is deliberately forgiving, because an app's card list will not spell things the way this catalogue does: it folds case, apostrophes and punctuation, then falls back to the longest catalogue name contained in the query or containing it. **Longest match wins**, which is why `"UOB Lady's Solitaire"` never resolves to `"UOB Lady's"`.

The twin caveat: a bare `'dbs-yuu'` is not a card id and is genuinely ambiguous between `dbs-yuu-amex` and `dbs-yuu-visa`. Both fold to the same length, so the tie-break is arbitrary. **Pin twins by explicit id.** `TWIN_GROUPS` lists all four registered groups.

A tile renders exactly two pieces of text: the card name, and a last-4 digit group. No amounts, no dates, no meters. Drawn at aspect-ratio 1.586 — ISO/IEC 7810 ID-1, the physical proportion of a payment card — that is enough: the ratio is what makes it read as a card, so no skeuomorphic decoration is needed.

**The last-4 digits are fictional.** They are generated, never stored — FNV-1a over the card id, mod 10000, zero-padded. No real card number appears anywhere in this repository.

```js
function last4(id){let h=0x811c9dc5;for(let i=0;i<id.length;i++){h^=id.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return String(h%10000).padStart(4,'0')}
```

## Using it

### Plain `<script>`

`dist/cards.global.js` is generated but committed, so a fresh clone is enough. It works over `file://`, which module scripts do not.

```html
<link rel="stylesheet" href="css/cards.css">
<script src="dist/cards.global.js"></script>

<article class="mc-card" id="tile">
  <div class="mc-card__crest" aria-hidden="true"></div>
  <div class="mc-card__wash" aria-hidden="true"></div>
  <div class="mc-card__body">
    <div class="mc-card__name">DBS Live Fresh</div>
    <div class="mc-card__last4">•••• 0388</div>
  </div>
</article>

<script>
  var vars = MutedCardSystem.cardCssVars(MutedCardSystem.resolveCard('dbs-live-fresh'));
  var tile = document.getElementById('tile');
  Object.keys(vars).forEach(function (k) { tile.style.setProperty(k, vars[k]); });
</script>
```

The two decorative layers must stay `aria-hidden` and must stay **before** the body in source order — the body is the only layer painted above the wash.

### ESM

```js
// npm install @alhazjm/cards
import { resolveCard, cardCssText } from '@alhazjm/cards';

const card = resolveCard("UOB Lady's Solitaire");
// { id: 'uob-ladys-solitaire', …, band: 'paper',
//   base: 'oklch(0.902 0.055 298)', motif: 'bloom' }

element.setAttribute('style', cardCssText(card, { motifStrength: 1.5 }));
```

### Frameworks

`cardStyles()` returns one inline style string per layer, for renderers that would rather not ship a stylesheet:

```jsx
const s = cardStyles(card);   // { band, base, tokens, root, crest, wash, content }

<article style={s.root}>
  <div style={s.crest} aria-hidden /><div style={s.wash} aria-hidden />
  <div style={s.content}>
    <div style={{ color: s.tokens.title }}>{card.name}</div>
    <div style={{ color: s.tokens.detail }}>•••• {last4(card.id)}</div>
  </div>
</article>
```

### Using your own cards

You do not need the catalogue at all — `cardCssVars({ band: 'ink', base: 'oklch(0.31 0.06 145)', motif: 'contour' })` works on any object with those three keys, and never consults `CARDS`. Hold your own records to the same rules with `validateCard()`, and to rule 05 with `validateCatalog([...CARDS, ...myRecords])` — that one is a property of a whole set, so it is the only check that does not travel per-card.

## API

| `src/motifs.js` | Purpose |
| --- | --- |
| `MOTIFS` | The 23 family ids, in library order. `plain` is the fallback. |
| `BANDS` | `['ink', 'paper']`. |
| `MOTIF_FAMILIES` | `{ id, label, usedBy, band, swatchBase }` per family — for building a picker or an index. |
| `motifImage(kind, band, strength = 1.5)` | The `background-image` value for one family. |
| `motifSize(kind)` | The matching `background-size`; `'auto'` for all but two families. |

| `src/tokens.js` | Purpose |
| --- | --- |
| `INK` / `PAPER` | The token set for each band: five text roles plus `barTrack` / `barFill`. |
| `ROLES` | `['title','detail','strong','muted','faint']`, quietest last. |
| `LABEL_ROLES` | The four roles held to 4.5:1; `strong` is held to 7:1. |
| `BAND_RANGES` | The L window each band's base must sit inside (rule 01). |
| `MAX_CHROMA` | `0.085` (rule 02). |
| `tokensFor(band)` | The token set for a band. Unknown bands get `PAPER` — the safer failure. |

| `src/card.js` | Purpose |
| --- | --- |
| `GEOMETRY` | `radius`, `aspect`, `padding`, `crestWidth`, `textColumn`, `crestMask`, `washStops`, `washEnd`, `shadow`. A coupled set, not independent knobs. |
| `cardCssVars(card, opts)` | The 12 `--mc-*` custom properties for one card. |
| `cardCssText(card, opts)` | The same thing as a `style="…"` string. |
| `cardStyles(card, opts)` | Per-layer inline styles: `{ band, base, tokens, root, crest, wash, content }`. |
| `toTransparent(color)` | A colour at alpha 0, keeping its hue. Not the `transparent` keyword. |

`opts` is `{ motifStrength = 1.5, scrim = 1 }`. `cardCssVars()` emits twelve properties: `--mc-base`, `--mc-base-fade`, `--mc-motif`, `--mc-motif-size`, `--mc-scrim` for the surface; `--mc-t-title` and `--mc-t-detail` for the shipped tile; and `--mc-t-strong`, `--mc-t-muted`, `--mc-t-faint`, `--mc-bar-track`, `--mc-bar-fill` **for content you add**. The stylesheet does not use that last group at all. They are emitted unconditionally so that an app putting its own content on a tile has values that are already known-safe on both bands, instead of inventing colours on top of a muted base — which is the one reliable way to lose the guarantee.

Eight more custom properties are declared by `css/cards.css` and never emitted by the JS, because they are geometry rather than identity: `--mc-font`, `--mc-radius`, `--mc-aspect`, `--mc-padding`, `--mc-crest-width`, `--mc-crest-aspect`, `--mc-crest-fade`, and `--mc-text-column` (default **74%**), which caps `.mc-card__name`'s `max-width`. That last one is set to the wash's end stop deliberately. The wash is flat to 50% and reaches zero at 74%, and the crest mask only starts opening at 56%, so capping the name at 74% is what makes "type never sits on an unwashed mark" a property of the geometry rather than a hope about how long card names happen to be. `GEOMETRY.textColumn` mirrors the value, and `test/card.test.js` asserts that the two agree and that the column never runs past `washEnd`.

### Tiles that are not the card ratio

Every motif is painted **once** across the crest box using percentage geometry, so the box's proportion *is* the artwork's proportion. Stretch the box to fill a taller tile and the drawing stretches with it — most visibly for the ring-based families (`wave`, `ripple`, `spiral`), whose circles become ellipses.

So the crest is pinned rather than stretched. `--mc-crest-aspect` defaults to **0.698**, which is `44% × 1.586` — exactly the full height on a card-ratio tile, so the default changes nothing here. On any other shape the crest keeps its designed proportion: a taller tile gets a shorter crest, a wider one crops it via the card's own `overflow: hidden`. Deforming the artwork is the one thing that cannot happen.

If your tiles size to their content, set the fade and leave the rest alone:

```css
.my-tile { --mc-aspect: auto; --mc-crest-fade: 72%; }
```

`--mc-crest-fade` (default `100%`, a no-op) is where the motif begins fading out vertically, so a short crest ends softly instead of cutting. You should not need to restate `mask-image` to get this — if you find yourself copying the mask to change the crest, that is a bug in this library, not in your CSS.

### Tiles that are not the reference width

Nine families repeat at a pitch fixed in **px** (`ripple` every 14px, `dotline` every 6px) inside an envelope sized in **percentages**. The envelope scales with the crest box; the pitch does not. So the number of marks across a tile is proportional to its width:

| `ripple` rings across the crest | 160px | 238px | 320px |
| --- | --- | --- | --- |
| default (`motifScale: 1`) | 7.2 | 10.7 | 14.4 |
| `motifScale: width / 238` | 10.7 | 10.7 | 10.7 |

Same CSS, different design: a small tile reads sparser and chunkier than the reference sheet, because the marks keep their absolute size while the tile shrinks around them. That is not automatically wrong — a fixed pitch is what you want from a texture, the way a hairline stays 1px — but it does mean that at another tile size you silently get something other than what the sheet shows.

To hold the sheet's proportions, pass the ratio:

```js
cardCssVars(card, { motifScale: tileWidth / MOTIF_REFERENCE_WIDTH })  // reference is 238
```

It multiplies every px length — mark widths and pitches together, plus the tile size of the two genuinely tiled families — so the family changes size without changing character. `motifScale: 1` is byte-identical to omitting it.

It is opt-in rather than automatic because it has a floor: much below about `0.6` the thinnest marks drop under a physical pixel and moiré, which looks worse than a slightly sparse motif. Degrees and percentages are left alone, being proportional to the box already.

| `src/catalog.js` | Purpose |
| --- | --- |
| `CARDS` | The 47 example records. |
| `GROUP_ORDER` | `['DBS','Citi','UOB','HSBC','OCBC','Others']`. |
| `TWIN_GROUPS` | The four registered network-twin groups (rule 05 exceptions). |
| `ACHROMATIC_CHROMA` | `0.02` — at or below this, hue carries nothing. |
| `resolveCard(query)` | Look up by id or display name; longest match wins. `null` if nothing matched. |
| `cardsByGroup()` | `[{ label, cards }]` in `GROUP_ORDER`. |

| `src/color.js` | Purpose |
| --- | --- |
| `parseOklch(str)` | `oklch(L C H[/A])` → `{ l, c, h, alpha }`. |
| `parseColor(str)` | Any colour this library emits → 8-bit RGBA, with a `clipped` flag. |
| `oklchToSrgb({l,c,h})` | OKLab matrices, per-channel clip, `clipped: true` when out of gamut. |
| `composite(fg, bg)` | Alpha-composite in encoded sRGB, the way a browser does it. |
| `relativeLuminance(rgb)` | WCAG 2.x relative luminance. |
| `contrastRatio(fg, bg)` | WCAG 2.x contrast, resolving alpha on either side first. |

| `src/validate.js` | Purpose |
| --- | --- |
| `CONTRAST_FLOORS` | `{ label: 4.5, strong: 7 }`. |
| `validateCard(card)` | Rules 01–03 and the floors for one card → `{ ok, errors, warnings, contrast }`. |
| `validateCatalog(cards)` | The above for every card, plus rule 05 and duplicate-id detection. |

`src/index.js` re-exports all of the above and adds `VERSION`. The global build exposes the same 33 names on `window.MutedCardSystem`.

## Adding a card

Four steps, about ten minutes, no visual review:

1. **Sample the dominant hue** of the physical card — the hue angle only. Lightness and saturation are the parts the system throws away.
2. **Choose the band.** Is the card closer to dark or to light? Mid-tones usually read better as Ink.
3. **Compose the base** as one `oklch(L C H)` string: L inside the band range, C at whatever makes it read right below the 0.085 cap, H copied exactly.
4. **Choose the motif family** — nearest in *shape impression*, not in colour. If the card is achromatic, the family must be unused by any other achromatic card in the same band.

Then add the record to `CARDS` and run `npm run validate`, which prints the count and every rule violation, followed by `npm test`. `npm run build` regenerates the committed global.

Full walkthrough with worked failures: [docs/ADDING-A-CARD.md](docs/ADDING-A-CARD.md). Why each rule exists: [docs/RECIPE.md](docs/RECIPE.md).

## The reference sheet

`index.html` is a single self-contained page — open it straight off disk, no server. It carries the argument in the same order as this README, renders all 47 tiles, and adds two controls the prose cannot:

- **Motif strength** (0–180%, ships at 150%) — push a motif past its shipped strength and watch the text column stay clean. That is rule 04 being demonstrated rather than asserted.
- **Column wash** (0–100%, ships at 100%) — turn it down and the motif starts creeping under the name. It is a demonstration of why the wash exists, not a setting to use.

## Project layout

```
src/motifs.js         The 23 families, motifImage(), motifSize()
src/tokens.js         Text roles and band ranges
src/card.js           Geometry and the four-layer composition
src/catalog.js        The 47 example records and lookup
src/color.js          OKLCH → sRGB → WCAG contrast, dependency-free
src/validate.js       The rules as an executable check
src/index.js          Barrel, VERSION
css/cards.css         Class-based stylesheet; reads the --mc-* properties
dist/cards.global.js  Generated, committed classic-script build
index.html            The reference sheet
scripts/              build-global.mjs, validate-catalog.mjs
test/                 node:test suites, no runner to install
docs/                 RECIPE, ADDING-A-CARD, INTEGRATION
```

## Design decisions

**No logos.** Roughly a hundred marks to source and license, and they mute badly — a wordmark reduced to 8% lightness is a smudge, not a brand. Motif geometry does the same job and is original work.

**No accent rail.** A coloured stripe down one edge reads as a status indicator — unread, overdue, selected — not as identity. The crest is unambiguously decoration.

**Tiles do not follow the viewer's colour scheme.** A card's band is a property of the card, not of the page. Flipping a Paper card to Ink in dark mode throws away the strongest cue the system has, and the tile brings its own surface either way.

**Motif is lightness-only.** The moment a motif carries hue it becomes a second colour competing with the base, and the contrast argument stops being a one-line proof.

**Network twins share a motif deliberately.** One artwork issued on Visa and on Amex is one design; separating them by motif would be a lie about the cards. The network goes in the display name, and rule 05 collapses registered twin groups to one owner before checking.

**The tile carries no application data by design.** A name and a digit group, nothing else. Balances, dates, meters and badges are an application's content, not this system's — what the system owes that application is a set of text colours already known-safe on both bands, which is what the five roles and the `--mc-bar-*` properties are for.

**`dist/` is committed.** Consumers have no build step, and a single-file page opened over `file://` cannot load ESM — module scripts are subject to CORS and `file://` origins are opaque. The classic-script global is the only thing that works everywhere, so it has to be present in a fresh clone. CI rebuilds it and fails if the committed copy differs.

**Browser requirements.** The crest layer needs `mask-image` with `mask-composite`, because two mask gradients are intersected to fade the motif in from the right and down from the top. The stylesheet ships both spellings — `-webkit-mask-composite: source-in` and `mask-composite: intersect` — and both are required: WebKit reads the prefixed pair, current engines read the unprefixed pair. Deleting either breaks that engine. Support beyond that has not been measured, so no claim is made here.

## Not affiliated

This project is independent and unofficial. It is **not affiliated with, endorsed by, or sponsored by** any bank, card issuer, payment network, or co-brand partner named anywhere in this repository.

Card and issuer names are the trademarks of their respective owners and are used nominatively, solely to identify which product a tile represents. This repository contains **no issuer logo, wordmark, artwork, photograph, or traced vector**. Every motif is original CSS geometry named for what it draws; no motif reproduces or is derived from any real card design, and none should be described as "the ‹issuer› pattern".

The colours are muted derivations of a general hue impression — rule 01 snaps lightness into a narrow band and rule 02 clamps chroma, so a published value is by construction a long way from wherever it started. They are not brand-colour specifications and must not be used as brand colours.

Full statement, including how to request a change: [TRADEMARKS.md](TRADEMARKS.md).

## Licence

MIT — see [LICENSE](LICENSE). The licence covers the code and data in this repository. It grants copyright permissions only, and cannot grant any right in a third party's trademarks or trade dress.
