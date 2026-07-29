# The recipe

Keep the hue and the shape of the motif; throw away the lightness and the
saturation, which are the parts that fight text.

That sentence is the whole technique. A tile here is three values — a lightness band,
a base colour, one motif family — and there is no fourth to tune. The point is not
minimalism: a surface described by three values can be **proved** legible once, for a
whole set, instead of eyeballed once per member. The shipped tile renders exactly two
pieces of text, a name and a four-digit group, at aspect-ratio 1.586 (ISO/IEC 7810
ID-1, the physical proportion of a payment card); everything else on it belongs to
the application that mounts it.

The rules are enforced by `src/validate.js` and the suite in `test/`. To add a card,
see [ADDING-A-CARD.md](./ADDING-A-CARD.md); for the API and the motif library, the
[README](../README.md).

---

## 01 — Band the lightness

**The rule.** Every surface sits in exactly one of two lightness bands. **Ink** is
L 0.27–0.34; **Paper** is L 0.90–0.97. Never a third, never between them.

**Why it exists.** Text colour is chosen per band, not per surface, and a token set
can only be *proved* to clear a contrast floor against a **bounded** range of
backgrounds. Two tight bands keep those ranges tiny: across the 47 catalogue entries
the 30 Ink bases span relative luminance 0.0202–0.0376 and the 17 Paper bases span
0.7172–0.9073, with nothing in between — exactly the region where neither white nor
near-black text is comfortable. Drop the rule and the failure is immediate: a green at
L 0.72, a perfectly reasonable colour, measures 3.79:1 on `detail` and 3.63:1 on
`muted` against a 4.5:1 floor, and no token rescues it, because darkening `muted`
pushes `title` the other way.

**Where it lives.** `BAND_RANGES` in `src/tokens.js` holds both windows;
`validateCard()` checks membership:

```
sc-simply-cash: rule 01 — L 0.72 is outside the paper band (0.9-0.97)
```

**Worked example.** HSBC Live+ is `oklch(0.30 0.078 22)`; HSBC Revolution is
`oklch(0.955 0.009 28)`. Six degrees of hue apart — as physical cards both read as
the same red family — yet the two tiles can never be confused in a list, because they
sit on opposite sides of the largest cue the system has. Band does the heavy lifting;
hue and motif do the fine separation inside it.

---

## 02 — Keep hue, cap chroma

**The rule.** Copy the hue angle exactly. Clamp chroma to ≤ 0.085. Lightness is
discarded and replaced by the band.

**Why it exists.** Hue is the cheap, robust identity signal — people recognise "the
blue one" from the corner of their eye, at thumbnail size, without reading. Chroma is
what makes a background loud: it raises the perceived energy of a surface without
moving its luminance much, so it fights type while contributing almost nothing to
identification. Capping it is therefore close to free. You keep the part of the
colour that names the thing and drop the part that only makes the text harder to
read.

**Where it lives.** `MAX_CHROMA = 0.085` in `src/tokens.js`:

```
sc-simply-cash: rule 02 — chroma 0.12 exceeds the 0.085 ceiling
```

**Worked example — Maybank XL.** Base `oklch(0.928 0.078 96)`. Chroma 0.078 sits just
under the ceiling and the tile is unmistakably **yellow** — nobody looking at it
would say cream, or beige, or "a light card". It is the loudest surface in the Paper
band, and it still measures `title` 14.06:1, `detail` 7.47:1, `muted` and `faint`
7.16:1 against a 4.5:1 floor, and `strong` 15.27:1 against 7:1.

That is the trade the cap buys: the hue survives at full recognisability while the
surface stays quiet enough to carry small type with margin to spare. Six others sit at
or above C 0.07 and behave the same, up to OCBC Great Eastern Cashflo at 0.085 exactly.

**The gamut caveat.** Near the top of the Paper band, violet and blue run out of sRGB
before they run out of chroma budget. `oklch(0.955 0.06 300)` is legal by rules 01 and
02 but not displayable, so the validator warns rather than errors and the fix is a
design call: sit the card at the band floor. UOB Lady's (L 0.90) and Lady's Solitaire
(L 0.902) are both there for that reason, and Solitaire still trips the warning — the
one warning the shipped catalogue carries, and an expected one.

---

## 03 — Motif as lightness only

**The rule.** Motifs are painted white-on-Ink or black-on-Paper at 3–11% base alpha —
most marks inside 4–9% — scaled by a strength control. No motif carries colour. Ever.

**Why it exists.** A coloured motif undoes rule 02 by the back door — saturated pixels
return, in a pattern instead of a wash. Worse, it makes legibility a per-motif,
per-surface question again: every family would need its own contrast argument against
every base it might sit on, which is 23 × 47 arguments instead of two. Restricted to a
lightness perturbation, a motif can only move the background slightly toward white or
slightly toward black, bounded by the alpha ceiling and nothing else.

**Where it lives.** `motifImage(kind, band, strength)` in `src/motifs.js`. Every
gradient mark — twenty-two of the 23 families — is emitted through one closure:

```js
const c = (a) =>
  band === 'ink'
    ? `rgba(255,255,255,${+(a * k).toFixed(4)})`
    : `rgba(15,20,32,${+(a * k).toFixed(4)})`;
```

**Worked example.** `dotgrid` at the default strength, in each band:

```
ink    radial-gradient(rgba(255,255,255,0.15) 1.4px,transparent 1.5px)
paper  radial-gradient(rgba(15,20,32,0.15) 1.4px,transparent 1.5px)
```

Identical geometry, identical alpha, different ink — that is the entire band switch
for a motif. `chevron` is the one family that needs an SVG, because a stroked
polyline has no gradient equivalent; its `stroke-opacity` goes through the same
multiplier, so it is an exception to the implementation and not to the rule.

None of the 23 families is traced from, or derived from, any issuer's card artwork.
They are generic geometric families named for what they draw.

### The alpha maths

- **Base alphas span 3–11%** — the values written into the family definitions, before
  any scaling. There are 18 distinct ones, pinned as a whole set in
  `test/motifs.test.js`.
- **The strength multiplier is clamped to [0, 1.8]** by
  `Math.min(1.8, Math.max(0, Number(strength) || 0))`. A negative number, `NaN` or a
  non-numeric argument becomes 0, which hides the motif rather than throwing.
- **The 1.5 default yields 4.5–16.5%.** That is what every tile in the repository ships
  at.
- **The 1.8 ceiling yields at most 19.8%.** Nothing reaches opacity, and nothing gets
  close to it.

Most marks sit inside 4–9%, and the two ends are worth naming rather than rounding the
claim away: `plain` bottoms out at 3% (it is meant to be barely there), and `brush`
peaks at 11%, which at the ceiling is 19.8%. Ten of the 23 families carry a stop
outside 4–9% — `plain` below it, and nine above. Of those nine, all but one are either
soft ramps that reach their peak at a single point (`brush`, `wordmark`, `swirl`,
`sheen`) or marks that cover very little of the crest: a 1.6%-wide ring (`ripple`),
1.4px dots on an 11px lattice (`dotgrid`), a 3.4px stroke (`chevron`), a small disc at
the centre of a rosette (`guilloche`). `crossplane`'s 0.095 diagonal is the only broad
flat fill up there.

The shared multiplier is what makes any of this checkable. Every alpha in the library
derives from the same clamped `k` — the twenty-two gradient families through `c()`,
`chevron` through its SVG's `stroke-opacity` — so there is **no code path that can emit
a saturated or an opaque motif mark**: not a mistake in one family, not a future
family, not a caller passing a hostile strength. `test/motifs.test.js` asserts that
over all 23 families
rather than spot-checking a few. Note what the ceiling is *not* doing, though: it is
not what keeps text legible — that is rule 04's job. It keeps the motif from becoming
a second colour field, which would matter even with no text on the tile at all.

---

## 04 — Crest the motif, wash the column

**The rule.** The motif occupies the trailing 44% of the tile, fading in from the
right and down from the top. A left-column wash in the tile's **own base colour**
holds the text zone flat, so type never touches pattern.

**Why it exists.** Rules 01–03 bound how dark or light a motif can make a pixel. They
do not stop it putting a hard edge through the middle of a word, which is a legibility
problem contrast ratios do not model at all: a 6% edge crossing a glyph stem passes
every ratio check and still reads as a smudge. Rule 04 is the spatial answer — keep
pattern and type in different parts of the tile, structurally rather than by taste per
card.

The tile is four stacked layers and the order is load-bearing: **root** (flat base),
**crest** (the masked motif), **wash** (a gradient of the tile's own base colour),
**content** (the text). The wash sits **above** the crest, which is what makes the
guarantee absolute rather than probabilistic: across the text column the topmost
non-text layer is the base at full opacity.

**Where it lives.** `GEOMETRY` in `src/card.js`, mirrored in `css/cards.css`. Four
things are one interlocking set:

| Value | Where | What it does |
| --- | --- | --- |
| `crestWidth: '44%'` | `GEOMETRY`, `--mc-crest-width` | Crest box starts at x = 56% |
| `washStops: '0 50%'`, `washEnd: '74%'` | `GEOMETRY`, `.mc-card__wash` | Base opaque to 50%, gone by 74% |
| `crestMask` — `transparent 0 → #000 48%` and `transparent 0 → #000 36%` | `GEOMETRY`, `.mc-card__crest` | Motif fades in across the crest box, and down from the top |
| `textColumn: '74%'` | `GEOMETRY`, `--mc-text-column` | Caps `.mc-card__name` at the wash's end |
| `crestAspect: '0.698'`, `crestFade: '100%'` | `GEOMETRY`, `--mc-crest-aspect` / `--mc-crest-fade` | Pins the crest box's own proportion so the artwork cannot stretch |

```
0% ──────────────── 50% ─── 56% ────────── 74% ── 77% ────────── 100%
   wash fully opaque  │       │              │      │
   no crest at all    │       │              │      └ crest mask at full
                      │       │              └ wash gone; name box capped here
                      │       └ crest box begins, its mask ≈ 0 here
                      └ wash begins to thin
```

The 6-point gap between the wash's opaque edge (50%) and the crest's left edge (56%)
is deliberate slack: the text column is protected twice, once by the crest not being
there and once by the wash painting over it. The horizontal mask ramps across the crest
box, so it reaches full strength at 56% + (0.48 × 44%) ≈ **77%** — a further 21 points
of runway before the motif is at its stated alpha. The vertical mask keeps the motif
off the top 36%, where the name sits; the digit group at the bottom left is protected
by the wash instead, which is why both mechanisms have to exist.

The fourth member of the set is `textColumn`, exposed as `--mc-text-column` and
defaulting to **74%** — the wash's end stop, not a coincidence. It caps
`.mc-card__name`'s `max-width`, so a name cannot extend past the point where the wash
has finished, no matter how long the card's name happens to be. Before the cap the name
box was `max-width: 100%`, which left the rule to a hope about label lengths; capping it
at the wash's end makes "type never sits on an unwashed mark" a property of the geometry
instead. `test/card.test.js` asserts that `GEOMETRY.textColumn` and the stylesheet agree
and that the column never runs past `washEnd`.

The fifth member is `crestAspect`, and it is the one that survives contact with a tile
that is not a credit card. Every motif is painted *once* across the crest box using
percentage geometry, which means the box's proportion **is** the artwork's proportion.
While the crest was pinned to the tile with `bottom: 0`, that was invisible — on a
card-ratio tile the box is `44% × 1.586 = 0.698`, and the artwork was drawn for exactly
that. Put the same tile on a taller, content-height layout and the crest grew with it,
stretching every family vertically; the ring-based ones (`wave`, `ripple`, `spiral`)
deformed into ellipses and gave it away.

So the box is pinned to `0.698` rather than stretched to the tile. That is a *derived*
number, not a taste call, and `test/card.test.js` re-derives it from `crestWidth ×
aspect` so it cannot drift out of sync with either. A taller tile now gets a crest of
the designed proportion that stops short — `crestFade` (`--mc-crest-fade`, default
`100%`, a no-op) says where it should start fading so the cut is soft. A wider tile gets
one that overflows and is cropped by the card's own `overflow: hidden`. Cropped or
faded, never deformed.

### Density is a separate axis from loudness

Rule 03 fixes how *loud* a motif is. It says nothing about how *dense* one is, and
those come apart. Nine families repeat at a pitch fixed in px inside an envelope
sized in percentages — `ripple` every 14px, `guilloche` every 8px, `dotline` every
6px. The envelope scales with the crest box; the pitch does not. So the mark count
across a tile is proportional to tile width: `ripple` draws about 7 rings at 160px
and about 14 at 320px, from identical CSS.

Nothing about that violates a rule, and contrast is untouched — the alphas are
bounded regardless. But it means a consumer at a different tile size gets a
different design from the one on this sheet, without any warning that they have.
`motifScale` closes it: pass `tileWidth / MOTIF_REFERENCE_WIDTH` (238) and every px
length scales together, so the family changes size without changing character.

It is opt-in, for a real reason. Scaling below roughly 0.6 pushes the thinnest
marks — 1px at `ripple` and `guilloche`, 1.2px at `dotline` — under a physical
pixel, where they alias into moiré. A slightly sparse motif is the better failure.

**Why they are coupled.** Widen the crest to 55% and its left edge moves to 45%, inside
the wash's opaque column — nothing visibly breaks, but the double guarantee silently
collapses into a single one that depends on the scrim being 1. Move the wash's end stop
earlier and the crest's ramp is no longer finished before the wash stops helping.
Soften the 48% mask stop and the motif arrives further left than the geometry assumes.
Widen `--mc-text-column` past 74% and a long name runs out of the washed column onto
live motif — the AA floor still holds, because the mark alphas are bounded, but the
guarantee degrades back into a hope about name lengths.
**Change any one of the five and you must re-check the others and re-run the contrast
suite.** They were chosen together; they are not five independent knobs.
(`cardCssVars(card, { scrim })` thins the wash, and below about 0.6 the motif starts
creeping under the text column — it exists so you can *see* what the wash does, not as
a setting to ship turned down.)

---

## 05 — Motif disambiguates the achromatics

**The rule.** Within one band, no two achromatic surfaces may share a motif family.
The deliberate exception is a network twin — one artwork issued across several
networks — which shares a family on purpose and carries the network in its label.

**Why it exists.** Muting works by keeping hue, and a black, charcoal or silver card
has no hue to keep. Rules 01–03 will happily produce two tiles that are the same
near-neutral dark grey with the same pattern, and no amount of contrast compliance
makes those tellable apart at a glance. Rule 05 is the only rule that is a property of
the **set** rather than of a single member, which is why it lives in
`validateCatalog()` and not `validateCard()`.

**Where it lives.** `ACHROMATIC_CHROMA = 0.02` in `src/catalog.js`:

```
rule 05 — achromatic ink cards share the "burst" motif: ocbc-90n, newbank-slate
```

Note what the message names: `c.twin || c.id`. Twin groups, registered in
`TWIN_GROUPS`, collapse to one owner before the comparison, so twins never collide
with themselves.

**Worked example — the achromatic half.** Measured against the 0.02 threshold, **25 of
the 47 bases qualify: 14 Ink and 11 Paper.** Near-neutral navies and charcoals fall in
too, intentionally — a navy at C 0.012 is not a colour anyone will name. For those 25
the motif is the only identity cue left, and they resolve to exactly **10 distinct
owners per band, each holding one family outright**: on Ink, `dbs-yuu` (Amex + Visa)
holds `wordmark`, `citi-m1` `dotline`, `uob-prvi-miles` (three networks) `sheen`,
`hsbc-travelone` `plain`, and six more; on Paper, `uob-one` holds `chevron`,
`citi-smrt` `converge`, `frank-by-ocbc` `panel`, `trust-cashback` `blob`, and six more.
Ten families claimed out of 23 in each band — and that headroom is the real design
constraint on the library's size. The motif count is not decoration; it is the budget
rule 05 spends.

Comparison is per band on purpose. Eight families are reused across bands —
`wordmark`, `emboss`, `spiral`, `panel`, `ripple`, `guilloche`, `facet`, `sheen` — which
is desirable, because Ink and Paper are already separated by the biggest cue the system
has, so spending a scarce family to separate them again would be waste. Chromatic
surfaces may share freely: `bloom` covers three cards, only one of them achromatic. The
scarcity bites only where hue has stopped working.

---

## Why this holds without per-card checking

The claim is strong: **≥ 4.5:1 on every label role and ≥ 7:1 on `strong`, for all 47
cards, at any motif strength**, with no per-card contrast work. Four steps.

1. **Rule 01 bounds the background's luminance.** A base sits in one of two narrow
   lightness windows, so the possible backgrounds per band form a small closed range —
   Ink spans relative luminance 0.0202–0.0376, Paper 0.7172–0.9073.
2. **Rule 02 bounds how far hue can move it.** Chroma ≤ 0.085 keeps every base close to
   its band's neutral, so that range stays tight across all hue angles, not just greys.
3. **Rule 04 makes the background behind text *exactly* the base.** The wash paints the
   text column in the tile's own base colour, above the crest, so the pixels under a
   glyph are the base alone — not base-plus-motif — at any `motifStrength`, including the
   1.8 maximum. This is why `validateCard()` measuring the base flat is sound rather
   than a shortcut.
4. **Therefore one fixed token set per band suffices.** Contrast becomes a property of
   the band, checked once against a bounded range, instead of a property of the card,
   checked 47 times and again on every addition.

Measured worst cases across the shipped catalogue:

| Roles | Worst | Card | Floor |
| --- | --- | --- | --- |
| Label roles (`title`, `detail`, `muted`, `faint`) | **6.45:1** | `uob-ladys` (`muted` / `faint`) | 4.5:1 |
| `strong` | **11.99:1** | `citi-cash-back-plus` | 7:1 |

Per band, the label minimum is 7.62:1 on Ink and 6.45:1 on Paper; the `strong`
minimum is 11.99:1 on Ink and 13.74:1 on Paper. The narrowest margin in the system is
about **1.4× the floor it must clear** — the headroom that makes "no per-card
checking" a safe promise rather than a lucky one.

`validateCatalog(CARDS).ok === true` for the shipped set, with the single sRGB
warning noted under rule 02. Enforcement lives in `test/`: `test/catalog.test.js`
covers rules 01–03 and 05, and `test/contrast.test.js` re-derives every ratio above
from `src/color.js` rather than trusting the validator, pinning the two worst cases so
erosion shows up as a failure instead of as a slightly worse number.

### The token sets

Exactly as they exist in `src/tokens.js` — the only text colours in the system. INK is
white-on-dark for bases at L 0.27–0.34; PAPER is near-black-on-light for bases at
L 0.90–0.97. `cardCssVars()` emits the set for the surface's band.

| Role | INK | PAPER | Floor | Custom property | What it is for |
| --- | --- | --- | --- | --- | --- |
| `title` | `rgba(255,255,255,.97)` | `oklch(0.22 0.02 258)` | 4.5:1 | `--mc-t-title` | The name. The one piece of text the shipped tile requires. |
| `detail` | `rgba(255,255,255,.8)` | `oklch(0.40 0.012 258)` | 4.5:1 | `--mc-t-detail` | Secondary identity; the digit group on the shipped tile. |
| `strong` | `#fff` | `oklch(0.18 0.02 258)` | **7:1** | `--mc-t-strong` | A headline you add. Held higher because large figures at low contrast are the common failure here. |
| `muted` | `rgba(255,255,255,.8)` | `oklch(0.41 0.014 258)` | 4.5:1 | `--mc-t-muted` | A supporting line. |
| `faint` | `rgba(255,255,255,.76)` | `oklch(0.41 0.014 258)` | 4.5:1 | `--mc-t-faint` | The quietest text still held to AA. Nothing goes below it. |

Two more values ship alongside, for an application that draws a meter or a rule on a
tile and needs marks already safe on both bands: `barTrack` (`rgba(255,255,255,.22)` /
`oklch(0.87 0.01 258)`, `--mc-bar-track`) and `barFill` (`rgba(255,255,255,.94)` /
`oklch(0.36 0.02 258)`, `--mc-bar-fill`).

**The shipped tile uses only `title` and `detail`.** The other five properties are
emitted on every tile and read by none of the stylesheet's rules. That is exactly the
point of them: an application putting its own content on a muted surface needs values
that are already known-safe on both bands. Reaching for them is the one way to keep the
guarantee; inventing a colour on top of a muted base is the one way to lose it.

The Paper tokens are not pure grey — they carry a trace of chroma at hue 258, enough to
read as considered rather than as default browser black, not enough to tint against a
warm base. `tokensFor(band)` returns PAPER for anything it does not recognise, because
dark text on an unknown light surface is the safer failure. One case sits outside the
argument entirely: forced-colors mode replaces the palette wholesale, so `css/cards.css`
drops both decorative layers under `@media (forced-colors: active)`.

---

## What this generalises to

Nothing above is about payment cards. The problem it solves is: **a surface has to
carry a brand's identity underneath text that has to stay readable**, and the two
requirements pull in opposite directions. Payment cards are an unusually hard instance —
47 of them, over half with no usable hue, and a set of owners who each chose their colours
to stand out from the others rather than to sit quietly under type. The same five moves
transfer wherever that shape recurs:

- **Playlist and album tiles.** Cover art is the identity and the title has to sit on
  it. Band the artwork's average lightness into two and cap the chroma of the derived
  wash, and the title stops needing a scrim that half-hides the art.
- **Team, project and workspace avatars.** Usually an initial on a generated colour. The
  generator is what produces the occasional unreadable tile; banding its output and
  capping chroma removes the failure case instead of blocklisting hues one at a time.
- **Integration and provider rows in a settings list.** Exactly rule 05's problem:
  several services are black, several are blue, and you cannot ship their logos. A motif
  plus a muted hue identifies the row without reproducing anyone's mark.
- **Any list where colour is the primary index** — calendar sources, tags, label chips,
  environment badges. The moment the list is long enough that two entries collide on
  hue, rule 05 is the thing you actually needed.

The transferable core is smaller than the five rules: **bound the background so the
foreground can be fixed.** Each rule shrinks the space the background may occupy — in
lightness (01), chroma (02), alpha (03), space (04), and across the set (05) — so that
one small, verified palette can sit on top of all of it.

---

Next: [ADDING-A-CARD.md](./ADDING-A-CARD.md) walks through adding card 48. Back to the
[README](../README.md) for the API and the motif library.

The digit groups shown on tiles are fictional placeholders derived from the card id;
no real card number appears anywhere in this repository. Card and issuer names are
trademarks of their respective owners and appear only to identify which product a tile
represents — see [TRADEMARKS.md](../TRADEMARKS.md).
