/**
 * Text tokens for the two lightness bands.
 *
 * Rule 01 bands every card into exactly one of these. Because the base colour
 * is confined to a narrow lightness range and the text column is washed flat
 * with that same base (rule 04), one fixed set of text colours per band clears
 * AA on every label — for every card, at any motif strength.
 *
 * That is what "contrast by construction" means here: contrast is a property
 * of the band, not something re-measured per card. `test/contrast.test.js`
 * proves it numerically for all 47 catalogue entries.
 *
 * The tile this library ships renders only `title` and `detail`. The other
 * roles exist because a real application puts its own content on these
 * surfaces, and the useful thing to hand it is a palette that is already
 * known-safe on both bands. Use them rather than inventing values on top of a
 * muted base — that is the one way to lose the guarantee.
 */

/**
 * Text roles, quietest last.
 *
 *   title    the card name. The one piece of text the shipped tile requires.
 *   detail   secondary identity — the last four digits on the shipped tile.
 *   strong   a headline you add. Held to 7:1 rather than 4.5:1, because large
 *            numerals set at low contrast are the most common failure in this
 *            kind of interface.
 *   muted    a supporting line.
 *   faint    the quietest text still held to AA. Nothing goes below it.
 */
export const ROLES = ['title', 'detail', 'strong', 'muted', 'faint'];

/** Roles held to 4.5:1. `strong` is held higher — see CONTRAST_FLOORS. */
export const LABEL_ROLES = ['title', 'detail', 'muted', 'faint'];

/** White-on-dark. Base lightness band: L 0.27-0.34. */
export const INK = {
  title: 'rgba(255,255,255,.97)',
  detail: 'rgba(255,255,255,.8)',
  strong: '#fff',
  muted: 'rgba(255,255,255,.8)',
  faint: 'rgba(255,255,255,.76)',
  barTrack: 'rgba(255,255,255,.22)',
  barFill: 'rgba(255,255,255,.94)',
};

/** Near-black-on-light. Base lightness band: L 0.90-0.97. */
export const PAPER = {
  title: 'oklch(0.22 0.02 258)',
  detail: 'oklch(0.40 0.012 258)',
  strong: 'oklch(0.18 0.02 258)',
  muted: 'oklch(0.41 0.014 258)',
  faint: 'oklch(0.41 0.014 258)',
  barTrack: 'oklch(0.87 0.01 258)',
  barFill: 'oklch(0.36 0.02 258)',
};

/**
 * The lightness window each band's base colour must sit inside, and the chroma
 * ceiling that applies to both (rule 02). `validateCard` enforces these, so a
 * card that would break the system fails the check rather than shipping as a
 * low-contrast tile.
 */
export const BAND_RANGES = {
  ink: { minL: 0.27, maxL: 0.34 },
  paper: { minL: 0.9, maxL: 0.97 },
};

/** Rule 02: clamp chroma to <= 0.085 so hue survives but stops shouting. */
export const MAX_CHROMA = 0.085;

/**
 * @param {string} band `'ink'` or `'paper'`.
 * @returns {typeof INK} The token set for that band. Unknown bands get PAPER,
 *   which is the safer failure: dark text on an unknown light surface.
 */
export function tokensFor(band) {
  return band === 'ink' ? INK : PAPER;
}
