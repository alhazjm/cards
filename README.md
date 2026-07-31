# The Muted Card System

A CSS technique for credit-card tiles: keep the card's **hue** and the **shape of its motif**, throw away the lightness and saturation that fight text.

23 motif families · 47 example cards · zero dependencies · no build step · MIT

**[See the live sheet →](https://alhazjm.github.io/cards/)**

---

## Why I made this

I like to make things I like to look at.

I was building [Kevin](https://github.com/alhazjm/kevin-agent), my personal expense agent, and redesigning its UI. The card tiles were the part I kept coming back to.

I didn't want to use the real card art. It's designed to be seen on its own, at arm's length — not to sit under a balance in 27px type. Put text on it and the text loses.

But I didn't want to flatten each card to a single colour either. Do that and every tile looks the same, which defeats the point of showing a card at all. About half of mine are black or silver anyway.

What I wanted was for every card I own to keep its own identity on screen — and for that to be a small ode to the design teams behind the physical cards, rather than a copy of their work.

## How I made it

With [Claude Design](https://claude.ai/design), working backwards from one constraint: it had to sit inside Kevin's muted palette.

- **A muted colour palette.** Copy the hue angle exactly — hue is what the eye recognises — then clamp lightness into one of two bands and cap chroma at `0.085`. Maybank XL stays unmistakably yellow; it just stops shouting.
- **Muted card *designs*.** The harder half. A colour alone can't separate a dozen black cards.
- **Pattern-finding.** I had Claude Design study Singapore credit cards and pull out the shapes that recur across them — engine-turned guilloche, low-poly facets, concentric arcs, metallic sweeps. Those became 23 families, each **redrawn from scratch as original CSS geometry** and named for what it draws, not for whose card it came from.
- **Contrast rules.** Motifs are painted in lightness only, at 3–11% alpha, and the text column is washed flat in the tile's own base colour. So the pixels behind every glyph are the base and nothing else — AA holds by construction, not by checking each card. Worst measured case across all 47: **6.45:1** on labels, **11.99:1** on the headline.
- **Design decisions.** No logos (≈100 marks to source and license, and they mute badly). No accent rail — it read as a status indicator rather than an identity cue. Where hue carries nothing, the motif is the only cue, so no two achromatic cards in a band may share one.

The full reasoning is in **[docs/RECIPE.md](docs/RECIPE.md)**.

## The motif library

![The 23 motif families, each a rounded swatch over the muted base colour it is most used with, captioned with what it draws and which cards use it. Top row: low-poly planes, hard diagonals, concentric arcs, engraved fine line, disc cluster, zigzag, topographic rings. Second: vertical ribs, painted sweep, soft scatter, concentric spiral, embossed relief, oversized glyph mass, light rays. Third: ornamental lace, dot lattice, dotted wave field, soft colour swirl, metallic sweep, converging lines, dotted outline. Last: two-tone split, plain black.](docs/motif-library.png)

*Generated from the library itself with `npm run shot` — it cannot drift from the code it documents. The [live sheet](https://alhazjm.github.io/cards/) is the current version, with a strength slider and the generated CSS for each family behind a copy button.*

All pure CSS. Twenty-two are gradients only; `chevron` needs an inline SVG data URL, because a stroked polyline has no gradient equivalent. There are no image or font files in this repository.

| id | What it draws | Band | | id | What it draws | Band |
| --- | --- | --- | --- | --- | --- | --- |
| `facet` | Low-poly planes | Ink | | `wordmark` | Oversized glyph mass | Paper |
| `crossplane` | Hard diagonals | Ink | | `burst` | Light rays | Ink |
| `ripple` | Concentric arcs | Ink | | `lace` | Ornamental lace | Ink |
| `guilloche` | Engraved fine line | Ink | | `dotgrid` | Dot lattice | Ink |
| `blob` | Disc cluster | Paper | | `wave` | Dotted wave field | Ink |
| `chevron` | Zigzag | Paper | | `swirl` | Soft colour swirl | Ink |
| `contour` | Topographic rings | Ink | | `sheen` | Metallic sweep | Ink |
| `rib` | Vertical ribs | Paper | | `converge` | Converging lines | Paper |
| `brush` | Painted sweep | Ink | | `dotline` | Dotted outline | Ink |
| `bloom` | Soft scatter | Paper | | `panel` | Two-tone split | Paper |
| `spiral` | Concentric spiral | Paper | | `plain` | Plain black | Ink |
| `emboss` | Embossed relief | Paper | | | | |

## How to use it

`dist/cards.global.js` is generated but committed, so a fresh clone is enough — and unlike a module script, it works over `file://`.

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

The two decorative layers must stay `aria-hidden` and must stay **before** the body — the body is the only layer painted above the wash.

Or as a module:

```js
import { resolveCard, cardCssText } from '@alhazjm/cards';

element.setAttribute('style', cardCssText(resolveCard("UOB Lady's Solitaire")));
```

The tile renders a name and a digit group, nothing else. Anything your app wants to add — balances, dates, meters — is your content, and `cardCssVars()` hands you text colours already checked against every base it ships (`--mc-t-strong`, `--mc-t-muted`, `--mc-bar-fill`). Use those rather than picking your own; that is what keeps the guarantee.

Every export: **[docs/API.md](docs/API.md)**. Adopting it in an existing app, including tiles that aren't the card ratio: **[docs/INTEGRATION.md](docs/INTEGRATION.md)**.

## Add your own card

A card is four values, so adding one is data — never CSS:

```js
{ id: 'sc-simply-cash', name: 'Standard Chartered Simply Cash',
  issuer: 'StanChart', group: 'Others',
  band: 'ink', base: 'oklch(0.30 0.02 145)', motif: 'panel' }
```

1. Sample the card's dominant **hue** — keep the angle, discard its lightness and chroma.
2. Pick the **band** it sits closer to: Ink (`L 0.27–0.34`) or Paper (`L 0.90–0.97`).
3. Compose the base at that lightness, chroma `≤ 0.085`.
4. Pick the nearest **motif**. If the card is near-neutral, check no other achromatic card in the same band already uses it.

Then `npm run validate` tells you whether it sits inside the recipe, and `npm test` re-checks contrast across the whole set. You don't have to add it to the catalogue at all — `cardCssVars()` takes any `{ band, base, motif }`.

Walkthrough: **[docs/ADDING-A-CARD.md](docs/ADDING-A-CARD.md)**.

## Disclaimer

This project is independent and unofficial. It is not affiliated with, endorsed by, or sponsored by any bank, card issuer, payment network, or co-brand partner named anywhere in this repository.

Card and issuer names are the trademarks of their respective owners and are used nominatively, solely to identify which product a tile represents. This repository contains no issuer logo, wordmark, artwork, photograph, or traced vector. Every motif is original CSS geometry named for what it draws; no motif reproduces or is derived from any real card design, and none should be described as "the ‹issuer› pattern".

Full statement: [TRADEMARKS.md](TRADEMARKS.md).

## License

[MIT](LICENSE) — code and data. It grants no trademark rights.

## Contact

Hadi — [alhazimhadi@gmail.com](mailto:alhazimhadi@gmail.com)

If you are a rights holder and want a name or a tile changed or removed, email me or open an issue.
