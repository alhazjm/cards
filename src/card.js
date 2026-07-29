/**
 * Tile composition — turning `{ band, base, motif }` into ready-to-use CSS.
 *
 * A muted tile is four stacked layers, and the order is load-bearing:
 *
 *   1. root     the base colour, flat, plus the radius/shadow
 *   2. crest    the motif, pinned to the trailing 44%, masked so it fades in
 *               from the right and down across the header row (rule 04)
 *   3. wash     a left-to-right gradient of the tile's *own base colour*,
 *               opaque across the text column and gone by 74%. This is what
 *               lets the crest run at 150% without ever touching type.
 *   4. content  the text, on top of the wash
 *
 * Two ways to consume it:
 *   - `cardCssVars()` + `css/cards.css` — class-based, best for plain HTML and
 *     for a single-file page that cannot run a build step.
 *   - `cardStyles()` — inline style strings, best inside a framework.
 */

import { motifImage, motifSize } from './motifs.js';
import { tokensFor } from './tokens.js';

/**
 * The crest mask, as a function of where the bottom fade begins.
 *
 * Two gradients, intersected: one fades the motif in from the right, the other
 * from the top so it never runs under the first line of text. The third stop
 * pair is the bottom fade — at the default `100%` the two stops coincide at
 * the very edge, so it is a no-op and the shipped tile is unchanged.
 *
 * @param {string} [fade='100%'] Where the motif starts fading out vertically.
 * @returns {string} A CSS `mask-image` value.
 */
export function crestMaskFor(fade = '100%') {
  return (
    'linear-gradient(90deg,transparent 0,#000 48%),' +
    `linear-gradient(180deg,transparent 0,#000 36%,#000 ${fade},transparent)`
  );
}

/**
 * Fixed geometry. These numbers are a coupled set, not independent knobs: the
 * crest width, the wash's 50%/74% stops, the mask stops and the text column
 * were chosen together so that pattern and type provably never overlap. Change
 * one and you must re-check the others and re-run the contrast suite.
 *
 * The tile is drawn at the ID-1 ratio (85.60 x 53.98 mm = 1.586), the physical
 * proportion of a real payment card. With only a name and a digit group on it,
 * a content-sized box reads as a generic panel; the card ratio is what makes it
 * read as a card without any skeuomorphic decoration.
 */
export const GEOMETRY = {
  radius: '16px',
  aspect: '1.586',
  padding: '14px 16px',
  crestWidth: '44%',
  /*
   * The crest box's own width/height ratio, and the reason v1.1 exists.
   *
   * Every motif is painted ONCE across the crest box using percentage
   * geometry, so the box's proportion IS the artwork's proportion — stretch
   * the box and you stretch the drawing. Letting the crest fill the tile is
   * only correct while the tile is at the card ratio; on a taller tile the
   * artwork deforms, most visibly for the families built from rings
   * (`wave`, `ripple`, `spiral`), which turn into ellipses.
   *
   * So the box is pinned instead of stretched. On a card-ratio tile this is
   * exactly the full height and changes nothing:
   *     0.44 x 1.586 = 0.698
   * which is the coupling `test/card.test.js` enforces. On a taller tile the
   * crest stops at its designed height and `crestFade` softens the cut; on a
   * shorter one it overflows and the card's own `overflow:hidden` crops it —
   * cropped, never deformed.
   */
  crestAspect: '0.698',
  crestFade: '100%',
  // How far text may run before it would leave the washed column. Kept here
  // and in css/cards.css; test/card.test.js asserts the two agree.
  textColumn: '74%',
  crestMask: crestMaskFor('100%'),
  washStops: '0 50%',
  washEnd: '74%',
  shadow:
    '0 1px 2px oklch(0.4 0.03 258 / .12),0 10px 24px -15px oklch(0.4 0.03 258 / .3)',
};

const COLOR_FN = /^\s*(oklch|oklab|lch|lab|rgba?|hsla?|hwb|color)\((.*)\)\s*$/i;

/**
 * Produce a fully-transparent version of a colour that keeps its hue.
 *
 * Why not just `transparent`? `transparent` is transparent *black*. A gradient
 * running from a colour to transparent black used to interpolate through grey
 * and leave a dirty fringe across the middle of the tile. Fading to the base's
 * own `... / 0` keeps the ramp clean everywhere, including in browsers that do
 * not premultiply gradient interpolation.
 *
 * @param {string} color Any CSS colour. Function forms and hex are handled
 *   exactly; anything else falls back to `transparent` with the caveat above.
 * @returns {string} The same colour at alpha 0.
 */
export function toTransparent(color) {
  const str = String(color).trim();

  const fn = COLOR_FN.exec(str);
  if (fn) {
    const [, name, args] = fn;
    // Drop any existing alpha, then re-add it as zero. Handles both the
    // `oklch(L C H)` and the `oklch(L C H / .5)` spellings, and the legacy
    // comma form `rgba(r,g,b,a)`.
    const slash = args.split('/');
    if (slash.length > 1) return `${name}(${slash[0].trim()} / 0)`;
    if (/^(rgba|hsla)$/i.test(name) && args.split(',').length === 4) {
      return `${name}(${args.split(',').slice(0, 3).join(',')},0)`;
    }
    return `${name}(${args.trim()} / 0)`;
  }

  if (/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(str)) {
    const hex = str.slice(1);
    if (hex.length === 3 || hex.length === 4) return `#${hex.slice(0, 3)}0`;
    return `#${hex.slice(0, 6)}00`;
  }

  return 'transparent';
}

/**
 * Normalise whatever the caller passed as a card into the three values the
 * system actually needs. Missing or unknown values degrade rather than throw —
 * an unknown motif renders `plain`, an unknown band renders `paper`.
 *
 * @param {{band?: string, base?: string, motif?: string}} card
 */
function normalise(card) {
  const band = card && card.band === 'ink' ? 'ink' : 'paper';
  const base = (card && card.base) || (band === 'ink' ? 'oklch(0.272 0.006 250)' : 'oklch(0.955 0.005 250)');
  const motif = (card && card.motif) || 'plain';
  return { band, base, motif };
}

/**
 * @typedef {object} MutedCardOptions
 * @property {number} [motifStrength=1.5] Alpha multiplier for the motif,
 *   clamped to [0, 1.8]. 1.5 is the shipped default; 0 hides the motif.
 * @property {number} [scrim=1] Opacity of the wash layer, 0-1. Below ~0.6 the
 *   motif starts to creep under the text column — the control exists to *see*
 *   why the wash is there, not because turning it down is safe.
 * @property {number} [motifScale=1] Multiplies every px length in the motif.
 *   Nine families repeat at a px pitch inside a percentage envelope, so their
 *   mark count follows tile width and a small tile reads sparser than the
 *   reference sheet. Pass `tileWidth / MOTIF_REFERENCE_WIDTH` to hold the
 *   sheet's proportions at any size. See `MOTIF_REFERENCE_WIDTH`.
 */

/**
 * CSS custom properties for one card. Pair with `css/cards.css`.
 *
 * @param {{band: string, base: string, motif: string}} card
 * @param {MutedCardOptions} [options]
 * @returns {Record<string, string>} Custom-property name -> value.
 */
export function cardCssVars(card, options = {}) {
  const { band, base, motif } = normalise(card);
  const { motifStrength = 1.5, scrim = 1, motifScale = 1 } = options;
  const t = tokensFor(band);

  return {
    '--mc-base': base,
    '--mc-base-fade': toTransparent(base),
    '--mc-motif': motifImage(motif, band, motifStrength, motifScale),
    '--mc-motif-size': motifSize(motif, motifScale),
    '--mc-scrim': String(Math.min(1, Math.max(0, scrim))),
    // Used by the shipped tile.
    '--mc-t-title': t.title,
    '--mc-t-detail': t.detail,
    // Available for content you add. Emitted unconditionally so that an app
    // extending the tile never has to reach back into the JS for a safe value.
    '--mc-t-strong': t.strong,
    '--mc-t-muted': t.muted,
    '--mc-t-faint': t.faint,
    '--mc-bar-track': t.barTrack,
    '--mc-bar-fill': t.barFill,
  };
}

/**
 * The same thing as a `style="..."` string, for the common case of setting it
 * on one element.
 *
 * @param {{band: string, base: string, motif: string}} card
 * @param {MutedCardOptions} [options]
 * @returns {string}
 */
export function cardCssText(card, options) {
  const vars = cardCssVars(card, options);
  return Object.keys(vars)
    .map((k) => `${k}:${vars[k]}`)
    .join(';');
}

/**
 * Per-layer inline style strings, for renderers that do not want a stylesheet.
 * The four values map onto the four layers described at the top of this file.
 *
 * @param {{band: string, base: string, motif: string}} card
 * @param {MutedCardOptions} [options]
 * @returns {{band: string, base: string, tokens: object, root: string, crest: string, wash: string, content: string}}
 */
export function cardStyles(card, options = {}) {
  const { band, base, motif } = normalise(card);
  const {
    motifStrength = 1.5,
    scrim = 1,
    motifScale = 1,
    crestFade = GEOMETRY.crestFade,
  } = options;
  const t = tokensFor(band);
  const g = GEOMETRY;
  const fade = toTransparent(base);
  const alpha = Math.min(1, Math.max(0, scrim));
  const mask = crestMaskFor(crestFade);

  return {
    band,
    base,
    tokens: t,
    root: [
      'position:relative',
      'overflow:hidden',
      `border-radius:${g.radius}`,
      `aspect-ratio:${g.aspect}`,
      `box-shadow:${g.shadow}`,
      `background:${base}`,
    ].join(';'),
    crest: [
      'position:absolute',
      'top:0',
      'right:0',
      // Deliberately not `bottom:0` — see GEOMETRY.crestAspect. The box is
      // pinned to its designed proportion so the artwork cannot deform.
      `width:${g.crestWidth}`,
      'height:auto',
      `aspect-ratio:${g.crestAspect}`,
      'pointer-events:none',
      'background-repeat:repeat',
      `-webkit-mask-image:${mask}`,
      // WebKit's prefixed property predates `mask-composite` and spells the
      // intersect operator `source-in`. Both lines are required: Safari reads
      // the prefixed pair, everything current reads the unprefixed pair.
      '-webkit-mask-composite:source-in',
      `mask-image:${mask}`,
      'mask-composite:intersect',
      `background-image:${motifImage(motif, band, motifStrength, motifScale)}`,
      `background-size:${motifSize(motif, motifScale)}`,
    ].join(';'),
    wash: [
      'position:absolute',
      'inset:0',
      'pointer-events:none',
      `background:linear-gradient(90deg,${base} ${g.washStops},${fade} ${g.washEnd})`,
      `opacity:${alpha.toFixed(3)}`,
    ].join(';'),
    content: [
      'position:relative',
      'height:100%',
      'box-sizing:border-box',
      `padding:${g.padding}`,
      'display:flex',
      'flex-direction:column',
      'justify-content:space-between',
      'align-items:flex-start',
      'gap:6px',
    ].join(';'),
  };
}
