/**
 * The Muted Card System — public entry point.
 *
 * A CSS technique for card tiles that stay recognisable without letting card
 * art fight the text on top of it. 23 pure-CSS motif families, a two-band
 * lightness system, and a contrast guarantee that holds by construction.
 * Zero dependencies, no build step, works from a plain <script> tag.
 */

export {
  MOTIFS,
  BANDS,
  MOTIF_FAMILIES,
  MOTIF_REFERENCE_WIDTH,
  motifImage,
  motifSize,
} from './motifs.js';
export {
  INK,
  PAPER,
  ROLES,
  LABEL_ROLES,
  BAND_RANGES,
  MAX_CHROMA,
  tokensFor,
} from './tokens.js';
export {
  GEOMETRY,
  cardCssVars,
  cardCssText,
  cardStyles,
  crestMaskFor,
  toTransparent,
} from './card.js';
export {
  CARDS,
  GROUP_ORDER,
  TWIN_GROUPS,
  ACHROMATIC_CHROMA,
  resolveCard,
  cardsByGroup,
} from './catalog.js';
export {
  parseOklch,
  parseColor,
  oklchToSrgb,
  composite,
  relativeLuminance,
  contrastRatio,
} from './color.js';
export { CONTRAST_FLOORS, validateCard, validateCatalog } from './validate.js';

export const VERSION = '1.2.0';
