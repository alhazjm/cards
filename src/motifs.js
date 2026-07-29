/**
 * The motif library — 23 families, all pure CSS.
 *
 * Rule 03 of the recipe: a motif carries *lightness only*. Every family is
 * painted white-on-Ink or black-on-Paper and nothing else. No motif carries
 * colour, so no motif can threaten type. Nothing here is traced from, or
 * derived from, any issuer's card artwork — these are generic geometric
 * families named for what they draw.
 *
 * Authored alphas span 3-11%. Most marks sit inside 4-9%; the two ends are
 * `plain` at 3% (barely a top-edge gradient) and `brush` at 11% (one soft
 * sweep with nothing else on the tile competing with it). Those exact numbers
 * are pinned in `test/motifs.test.js`, because a docstring drifts and a test
 * does not.
 *
 * Each family is a `background-image` value. Some also need a fixed
 * `background-size` (see `motifSize`); the rest tile at `auto`.
 */

/** Canonical family ids, in library order. `plain` is the fallback. */
export const MOTIFS = [
  'facet',
  'crossplane',
  'ripple',
  'guilloche',
  'blob',
  'chevron',
  'contour',
  'rib',
  'brush',
  'bloom',
  'spiral',
  'emboss',
  'wordmark',
  'burst',
  'lace',
  'dotgrid',
  'wave',
  'swirl',
  'sheen',
  'converge',
  'dotline',
  'panel',
  'plain',
];

/** The two lightness bands. See `tokens.js` for the text tokens each implies. */
export const BANDS = ['ink', 'paper'];

/**
 * The tile width the library is drawn for, in px.
 *
 * Nine families repeat at a pitch fixed in px (`ripple` every 14px, `dotline`
 * every 6px, and so on) inside an envelope sized in percentages. The envelope
 * therefore scales with the crest box and the pitch does not, so the number of
 * marks across the crest is proportional to tile width — a `ripple` tile shows
 * about 7 rings at 160px and about 14 at 320px. Same CSS, different character:
 * smaller tiles read sparser and chunkier than the reference sheet, because
 * the marks keep their absolute size while the tile shrinks around them.
 *
 * That is not automatically wrong — a fixed pitch is what you want from a
 * texture, the same way a hairline stays 1px — but it does mean a consumer at
 * a different tile size silently gets a different design. `motifImage`'s
 * `scale` parameter is the way out: pass `yourTileWidth / MOTIF_REFERENCE_WIDTH`
 * and the family keeps the exact proportions shown on the sheet.
 *
 * Scaling is opt-in rather than automatic because it has a floor: much below
 * about 0.6 the thinnest marks fall under a physical pixel and moiré, which is
 * worse than a slightly sparse motif.
 */
export const MOTIF_REFERENCE_WIDTH = 238;

/**
 * Multiply every px length in a CSS value.
 *
 * Applied to the whole generated string rather than to each authored literal,
 * so a family cannot be added with a pitch that quietly ignores the scale.
 * Deliberately only touches px: the conic families are authored in degrees and
 * the envelopes in percentages, and both are already proportional to the box.
 * `chevron` carries no px at all — it is an SVG in its own coordinate space,
 * and scales via `motifSize` instead.
 */
function scalePx(css, scale) {
  const s = Number(scale);
  if (!Number.isFinite(s) || s === 1 || s <= 0) return css;
  return css.replace(/([\d.]+)px/g, (_, n) => `${+(parseFloat(n) * s).toFixed(4)}px`);
}

/**
 * Build the `background-image` for one motif family.
 *
 * @param {string} kind    A family id from `MOTIFS`. Anything unknown falls
 *                         back to `plain`, on purpose — a card with no usable
 *                         motif still reads correctly.
 * @param {string} band    `'ink'` (white marks) or `'paper'` (near-black marks).
 * @param {number} [strength=1.5]  Alpha multiplier. Clamped to [0, 1.8]. At
 *                         the 1.5 default the authored 3-11% alphas render at
 *                         4.5-16.5%; at the 1.8 ceiling, at most 19.8%.
 * @param {number} [scale=1]  Multiplies every px length in the result — both
 *                         mark widths and repeat pitches, so the family keeps
 *                         its exact character and only changes size. See
 *                         `MOTIF_REFERENCE_WIDTH` for why you might want this.
 * @returns {string} A CSS `background-image` value.
 */
export function motifImage(kind, band, strength = 1.5, scale = 1) {
  const k = Math.min(1.8, Math.max(0, Number(strength) || 0));

  // Every gradient mark in the library goes through this helper. `chevron` is
  // the one exception — it is a stroked SVG, so its alpha rides on
  // `stroke-opacity` instead — but it derives that alpha from the same clamped
  // `k`, and paints the same two band colours. So the guarantee is unchanged:
  // no code path in this file can emit a saturated or fully-opaque motif mark.
  const c = (a) =>
    band === 'ink'
      ? `rgba(255,255,255,${+(a * k).toFixed(4)})`
      : `rgba(15,20,32,${+(a * k).toFixed(4)})`;

  return scalePx(paintFamily(kind, band, c, k), scale);
}

/** The switch, unscaled. Split out so `motifImage` can post-process it. */
function paintFamily(kind, band, c, k) {
  switch (kind) {
    case 'facet':
      return `conic-gradient(from 196deg at 24% 30%,${c(0.075)} 0 40deg,transparent 40deg 92deg,${c(0.042)} 92deg 148deg,transparent 148deg),conic-gradient(from 14deg at 44% 68%,${c(0.055)} 0 28deg,transparent 28deg 74deg,${c(0.075)} 74deg 118deg,transparent 118deg),linear-gradient(112deg,${c(0.04)} 0 16%,transparent 16% 33%,${c(0.058)} 33% 40%,transparent 40%)`;
    case 'crossplane':
      return `linear-gradient(116deg,${c(0.095)} 0 27%,transparent 27.3%),linear-gradient(-64deg,${c(0.05)} 0 33%,transparent 33.3%),linear-gradient(148deg,${c(0.062)} 0 54%,transparent 54.3%)`;
    case 'ripple':
      return `radial-gradient(circle at 76% 16%,transparent 0 44%,${c(0.1)} 44% 45.6%,transparent 45.6%),repeating-radial-gradient(circle at 76% 16%,${c(0.05)} 0 1px,transparent 1px 14px),radial-gradient(120% 110% at 76% 12%,${c(0.06)},transparent 60%)`;
    case 'guilloche':
      return `repeating-conic-gradient(from 0deg at 60% 52%,${c(0.075)} 0 .35deg,transparent .35deg 2.4deg),repeating-radial-gradient(circle at 60% 52%,${c(0.055)} 0 1px,transparent 1px 8px),radial-gradient(circle at 60% 52%,${c(0.1)} 0 11%,transparent 11.4%)`;
    case 'blob':
      return `radial-gradient(circle at 18% 84%,${c(0.085)} 0 12%,transparent 12.4%),radial-gradient(circle at 44% 90%,${c(0.07)} 0 10%,transparent 10.4%),radial-gradient(circle at 68% 82%,${c(0.09)} 0 13%,transparent 13.4%),radial-gradient(circle at 92% 90%,${c(0.07)} 0 10.5%,transparent 10.9%)`;
    case 'chevron': {
      // The one family that needs an SVG: a stroked polyline has no gradient
      // equivalent. Colour is percent-encoded because it sits in a data: URL.
      const st = band === 'ink' ? '%23ffffff' : '%230f1420';
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='15'%3E%3Cpath d='M-2 12 4.5 3 11 12 17.5 3 24 12' fill='none' stroke='${st}' stroke-opacity='${+(0.1 * k).toFixed(4)}' stroke-width='3.4'/%3E%3C/svg%3E")`;
    }
    case 'contour':
      return `repeating-radial-gradient(ellipse 130% 62% at 26% 128%,${c(0.07)} 0 1px,transparent 1px 17px),repeating-radial-gradient(ellipse 90% 50% at 88% -20%,${c(0.055)} 0 1px,transparent 1px 14px)`;
    case 'rib':
      return `repeating-linear-gradient(90deg,${c(0.075)} 0 2px,transparent 2px 12px),linear-gradient(180deg,${c(0.045)},transparent 34%)`;
    case 'brush':
      return `radial-gradient(54% 20% at 40% 46%,${c(0.11)},transparent 74%),radial-gradient(46% 15% at 68% 64%,${c(0.085)},transparent 72%),radial-gradient(38% 13% at 56% 30%,${c(0.065)},transparent 72%)`;
    case 'bloom':
      return `radial-gradient(circle at 70% 30%,${c(0.08)} 0 7%,transparent 7.4%),radial-gradient(circle at 84% 54%,${c(0.07)} 0 10%,transparent 10.4%),radial-gradient(circle at 58% 70%,${c(0.062)} 0 8%,transparent 8.4%),radial-gradient(circle at 94% 22%,${c(0.05)} 0 5.5%,transparent 5.9%),radial-gradient(circle at 72% 90%,${c(0.055)} 0 7%,transparent 7.4%)`;
    case 'spiral':
      return `repeating-radial-gradient(circle at 70% 48%,${c(0.075)} 0 1.5px,transparent 1.5px 7px)`;
    case 'emboss':
      return `repeating-linear-gradient(0deg,${c(0.058)} 0 2px,transparent 2px 9px),linear-gradient(104deg,transparent 40%,${c(0.04)} 60%,transparent 78%)`;
    case 'wordmark':
      // "Oversized glyph mass" — the *silhouette* of a large letterform sitting
      // off the edge, not any particular letter and not any issuer's type.
      return `radial-gradient(56% 66% at 62% 52%,${c(0.095)},transparent 72%),linear-gradient(90deg,transparent 38%,${c(0.05)} 56%,transparent 74%)`;
    case 'burst':
      return `repeating-conic-gradient(from 250deg at 84% 4%,${c(0.062)} 0 1.4deg,transparent 1.4deg 9deg),radial-gradient(70% 80% at 84% 4%,${c(0.075)},transparent 66%)`;
    case 'lace':
      return `repeating-radial-gradient(circle at 20% 20%,${c(0.055)} 0 1px,transparent 1px 9px),repeating-radial-gradient(circle at 80% 72%,${c(0.055)} 0 1px,transparent 1px 11px)`;
    case 'dotgrid':
      return `radial-gradient(${c(0.1)} 1.4px,transparent 1.5px)`;
    case 'wave':
      return `repeating-radial-gradient(ellipse 140% 38% at 18% 50%,${c(0.075)} 0 1.5px,transparent 1.5px 12px)`;
    case 'swirl':
      return `radial-gradient(62% 90% at 20% 30%,${c(0.095)},transparent 64%),radial-gradient(70% 80% at 86% 70%,${c(0.075)},transparent 62%),radial-gradient(50% 60% at 60% 12%,${c(0.055)},transparent 60%)`;
    case 'sheen':
      return `linear-gradient(104deg,transparent 0 22%,${c(0.095)} 34%,transparent 46% 62%,${c(0.062)} 72%,transparent 84%)`;
    case 'converge':
      return `repeating-conic-gradient(from 202deg at 50% 128%,${c(0.07)} 0 .9deg,transparent .9deg 6deg)`;
    case 'dotline':
      return `repeating-radial-gradient(circle at 62% 50%,${c(0.075)} 0 1.2px,transparent 1.2px 6px)`;
    case 'panel':
      return `linear-gradient(180deg,transparent 0 56%,${c(0.09)} 56%)`;
    case 'plain':
    default:
      return `linear-gradient(180deg,${c(0.03)},transparent 60%)`;
  }
}

/**
 * The `background-size` a family needs. Only the two genuinely tiled families
 * pin a size; every other family is drawn once across the crest box.
 *
 * @param {string} kind A family id from `MOTIFS`.
 * @returns {string} A CSS `background-size` value.
 */
export function motifSize(kind, scale = 1) {
  // These two are the genuinely tiled families, so their tile size is their
  // pitch — it has to move with `scale` exactly like the gradient pitches do,
  // or a scaled dotgrid would have resized dots on an unchanged lattice.
  if (kind === 'dotgrid') return scalePx('11px 11px', scale);
  if (kind === 'chevron') return scalePx('22px 15px', scale);
  return 'auto';
}

/**
 * The library, as data — for building a motif index or a picker UI.
 * `band` / `swatchBase` are only the band and base each family is *shown* in
 * on the reference sheet; any family works in either band.
 */
export const MOTIF_FAMILIES = [
  { id: 'facet',      label: 'Low-poly planes',      usedBy: 'HSBC · UOB EVOL',                   band: 'ink',   swatchBase: 'oklch(0.315 0.07 22)' },
  { id: 'crossplane', label: 'Hard diagonals',       usedBy: 'Live+ · Esso · Vantage',            band: 'ink',   swatchBase: 'oklch(0.30 0.078 22)' },
  { id: 'ripple',     label: 'Concentric arcs',      usedBy: 'Cash Back · Infinity · OCBC Rewards', band: 'ink', swatchBase: 'oklch(0.335 0.078 252)' },
  { id: 'guilloche',  label: 'Engraved fine line',   usedBy: 'Citi Rewards · Prestige',           band: 'ink',   swatchBase: 'oklch(0.315 0.052 196)' },
  { id: 'blob',       label: 'Disc cluster',         usedBy: 'Trust Cashback',                    band: 'paper', swatchBase: 'oklch(0.968 0.006 258)' },
  { id: 'chevron',    label: 'Zigzag',               usedBy: 'UOB One',                           band: 'paper', swatchBase: 'oklch(0.949 0.005 250)' },
  { id: 'contour',    label: 'Topographic rings',    usedBy: 'UOB Visa Signature',                band: 'ink',   swatchBase: 'oklch(0.322 0.03 128)' },
  { id: 'rib',        label: 'Vertical ribs',        usedBy: 'Maybank XL',                        band: 'paper', swatchBase: 'oklch(0.928 0.078 96)' },
  { id: 'brush',      label: 'Painted sweep',        usedBy: 'DBS Live Fresh',                    band: 'ink',   swatchBase: 'oklch(0.30 0.038 16)' },
  { id: 'bloom',      label: 'Soft scatter',         usedBy: "Woman's · Lady's Solitaire",        band: 'paper', swatchBase: 'oklch(0.902 0.055 298)' },
  { id: 'spiral',     label: 'Concentric spiral',    usedBy: "Takashimaya · UOB Lady's",          band: 'paper', swatchBase: 'oklch(0.90 0.058 302)' },
  { id: 'emboss',     label: 'Embossed relief',      usedBy: 'Altitude · Amex · Cashflo',         band: 'paper', swatchBase: 'oklch(0.945 0.005 250)' },
  { id: 'wordmark',   label: 'Oversized glyph mass', usedBy: 'yuu · OCBC 365',                    band: 'paper', swatchBase: 'oklch(0.955 0.016 26)' },
  { id: 'burst',      label: 'Light rays',           usedBy: 'OCBC 90°N',                         band: 'ink',   swatchBase: 'oklch(0.278 0.008 250)' },
  { id: 'lace',       label: 'Ornamental lace',      usedBy: 'UOB Visa Infinite',                 band: 'ink',   swatchBase: 'oklch(0.285 0.018 282)' },
  { id: 'dotgrid',    label: 'Dot lattice',          usedBy: 'UOB Lazada',                        band: 'ink',   swatchBase: 'oklch(0.30 0.05 286)' },
  { id: 'wave',       label: 'Dotted wave field',    usedBy: 'UOB Preferred',                     band: 'ink',   swatchBase: 'oklch(0.315 0.06 250)' },
  { id: 'swirl',      label: 'Soft colour swirl',    usedBy: 'UOB Singtel',                       band: 'ink',   swatchBase: 'oklch(0.32 0.055 16)' },
  { id: 'sheen',      label: 'Metallic sweep',       usedBy: 'PRVI Miles ×3 · Absolute',          band: 'ink',   swatchBase: 'oklch(0.292 0.016 62)' },
  { id: 'converge',   label: 'Converging lines',     usedBy: 'Citi SMRT',                         band: 'paper', swatchBase: 'oklch(0.956 0.006 250)' },
  { id: 'dotline',    label: 'Dotted outline',       usedBy: 'Citi M1',                           band: 'ink',   swatchBase: 'oklch(0.295 0.01 78)' },
  { id: 'panel',      label: 'Two-tone split',       usedBy: 'FRANK · SAFRA',                     band: 'paper', swatchBase: 'oklch(0.945 0.004 250)' },
  { id: 'plain',      label: 'Plain black',          usedBy: 'HSBC TravelOne · fallback',         band: 'ink',   swatchBase: 'oklch(0.272 0.006 250)' },
];
