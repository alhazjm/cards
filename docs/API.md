# API reference

Every export, by module. The narrative versions live in
[RECIPE.md](RECIPE.md) (why the rules are what they are),
[ADDING-A-CARD.md](ADDING-A-CARD.md) (adding to the catalogue) and
[INTEGRATION.md](INTEGRATION.md) (adopting it in an existing app).

`src/index.js` re-exports everything below and adds `VERSION`. The committed global build exposes
the same 35 names on `window.MutedCardSystem`, so a page with no build step gets
an identical surface.


| `src/motifs.js` | Purpose |
| --- | --- |
| `MOTIFS` | The 23 family ids, in library order. `plain` is the fallback. |
| `BANDS` | `['ink', 'paper']`. |
| `MOTIF_FAMILIES` | `{ id, label, usedBy, band, swatchBase }` per family — for building a picker or an index. |
| `motifImage(kind, band, strength = 1.5, scale = 1)` | The `background-image` value for one family. `scale` multiplies every px length. |
| `motifSize(kind, scale = 1)` | The matching `background-size`; `'auto'` for all but two families. |
| `MOTIF_REFERENCE_WIDTH` | `238` — the tile width the library is drawn for. Pass `yourWidth / 238` as `scale` to hold the reference density. |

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
| `GEOMETRY` | `radius`, `aspect`, `padding`, `crestWidth`, `crestAspect`, `crestFade`, `textColumn`, `crestMask`, `washStops`, `washEnd`, `shadow`. A coupled set, not independent knobs. |
| `crestMaskFor(fade = '100%')` | The crest `mask-image`, parameterised by where the bottom fade begins. |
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

