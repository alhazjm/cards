/**
 * The card catalogue — 47 Singapore consumer credit cards.
 *
 * Each entry is the *whole* design of a tile: a band, a base colour, and one
 * motif family name. Nothing else. That is the point of the system — adding a
 * card is three values and an enum, not an art task.
 *
 * These describe how a tile *represents* a card. They are not reproductions
 * of anything: no issuer artwork, logo, photograph or traced vector is
 * included here or anywhere in this repository, and no motif is derived from a
 * specific piece of card art. Card names appear only to identify which product
 * a tile stands for. See TRADEMARKS.md.
 *
 * Colours are the hue of each card sampled and then muted per rules 01-02:
 * the hue angle is kept, lightness is snapped into one of two bands, and
 * chroma is capped at 0.085.
 */

/**
 * Cards issued as one piece of artwork across several networks. They
 * deliberately *share* a motif family: muting cannot separate what was never
 * visually separate, and giving them different motifs would be a lie about the
 * cards. The network goes in the label instead, and hue separates them only
 * where the physical cards genuinely differ (PRVI Miles does; yuu does not).
 *
 * Rule 05's "no two achromatic cards share a motif" is checked *per twin
 * group*, so these are the registered exceptions.
 *
 * Note: the reference sheet names three twin sets in prose (PRVI Miles, yuu,
 * 90°N). `dbs-altitude` is a fourth by exactly the same logic — one product
 * issued on Visa and on Amex — and is registered here so the rule-05 invariant
 * in `test/catalog.test.js` is honest rather than special-cased.
 */
export const TWIN_GROUPS = {
  'uob-prvi-miles': ['uob-prvi-miles-amex', 'uob-prvi-miles-mastercard', 'uob-prvi-miles-visa'],
  'dbs-yuu': ['dbs-yuu-amex', 'dbs-yuu-visa'],
  'ocbc-90n': ['ocbc-90n-mastercard', 'ocbc-90n-visa'],
  'dbs-altitude': ['dbs-altitude', 'dbs-altitude-amex'],
};

/**
 * Chroma at or below this reads as achromatic — black, silver, charcoal, white
 * — where hue carries almost nothing and the motif becomes the only identity
 * cue. Roughly a third of the catalogue sits here.
 */
export const ACHROMATIC_CHROMA = 0.02;

/** @type {ReadonlyArray<{id: string, name: string, issuer: string, group: string, band: 'ink'|'paper', base: string, motif: string, twin?: string}>} */
export const CARDS = [
  // --- DBS ---
  { id: 'dbs-live-fresh',      name: 'DBS Live Fresh',      issuer: 'DBS',     group: 'DBS',  band: 'ink',   base: 'oklch(0.30 0.038 16)',    motif: 'brush' },
  { id: 'dbs-yuu-amex',        name: 'DBS yuu Amex',        issuer: 'DBS',     group: 'DBS',  band: 'ink',   base: 'oklch(0.282 0.016 252)',  motif: 'wordmark',   twin: 'dbs-yuu' },
  { id: 'dbs-yuu-visa',        name: 'DBS yuu Visa',        issuer: 'DBS',     group: 'DBS',  band: 'ink',   base: 'oklch(0.285 0.014 252)',  motif: 'wordmark',   twin: 'dbs-yuu' },
  { id: 'dbs-altitude',        name: 'DBS Altitude',        issuer: 'DBS',     group: 'DBS',  band: 'paper', base: 'oklch(0.945 0.005 250)',  motif: 'emboss',     twin: 'dbs-altitude' },
  { id: 'dbs-vantage',         name: 'DBS Vantage',         issuer: 'DBS',     group: 'DBS',  band: 'ink',   base: 'oklch(0.278 0.018 84)',   motif: 'crossplane' },
  { id: 'dbs-altitude-amex',   name: 'DBS Altitude Amex',   issuer: 'DBS',     group: 'DBS',  band: 'paper', base: 'oklch(0.95 0.004 250)',   motif: 'emboss',     twin: 'dbs-altitude' },
  { id: 'dbs-womans-world',    name: "DBS Woman's World",   issuer: 'DBS',     group: 'DBS',  band: 'paper', base: 'oklch(0.943 0.024 182)',  motif: 'bloom' },
  { id: 'dbs-womans',          name: "DBS Woman's",         issuer: 'DBS',     group: 'DBS',  band: 'paper', base: 'oklch(0.956 0.014 82)',   motif: 'bloom' },
  { id: 'dbs-takashimaya',     name: 'DBS Takashimaya',     issuer: 'DBS',     group: 'DBS',  band: 'ink',   base: 'oklch(0.29 0.03 12)',     motif: 'spiral' },
  { id: 'dbs-esso',            name: 'DBS Esso',            issuer: 'DBS',     group: 'DBS',  band: 'ink',   base: 'oklch(0.30 0.032 250)',   motif: 'crossplane' },
  { id: 'safra-dbs',           name: 'SAFRA DBS',           issuer: 'DBS',     group: 'DBS',  band: 'ink',   base: 'oklch(0.30 0.026 146)',   motif: 'panel' },

  // --- Citi ---
  { id: 'citi-cash-back-plus', name: 'Citi Cash Back+',     issuer: 'Citi',    group: 'Citi', band: 'ink',   base: 'oklch(0.335 0.078 252)',  motif: 'ripple' },
  { id: 'citi-cash-back',      name: 'Citi Cash Back',      issuer: 'Citi',    group: 'Citi', band: 'ink',   base: 'oklch(0.32 0.07 246)',    motif: 'ripple' },
  { id: 'citi-rewards',        name: 'Citi Rewards',        issuer: 'Citi',    group: 'Citi', band: 'ink',   base: 'oklch(0.315 0.052 196)',  motif: 'guilloche' },
  { id: 'citi-m1',             name: 'Citi M1',             issuer: 'Citi',    group: 'Citi', band: 'ink',   base: 'oklch(0.295 0.01 78)',    motif: 'dotline' },
  { id: 'citi-premiermiles',   name: 'Citi PremierMiles',   issuer: 'Citi',    group: 'Citi', band: 'paper', base: 'oklch(0.943 0.005 240)',  motif: 'guilloche' },
  { id: 'citi-smrt',           name: 'Citi SMRT',           issuer: 'Citi',    group: 'Citi', band: 'paper', base: 'oklch(0.956 0.006 250)',  motif: 'converge' },
  { id: 'citi-prestige',       name: 'Citi Prestige',       issuer: 'Citi',    group: 'Citi', band: 'ink',   base: 'oklch(0.28 0.02 250)',    motif: 'guilloche' },

  // --- UOB ---
  { id: 'uob-one',                 name: 'UOB One',                 issuer: 'UOB', group: 'UOB', band: 'paper', base: 'oklch(0.949 0.005 250)', motif: 'chevron' },
  { id: 'uob-preferred',           name: 'UOB Preferred',           issuer: 'UOB', group: 'UOB', band: 'ink',   base: 'oklch(0.315 0.06 250)',  motif: 'wave' },
  { id: 'uob-evol',                name: 'UOB EVOL',                issuer: 'UOB', group: 'UOB', band: 'ink',   base: 'oklch(0.30 0.05 252)',   motif: 'facet' },
  { id: 'uob-ladys',               name: "UOB Lady's",              issuer: 'UOB', group: 'UOB', band: 'paper', base: 'oklch(0.90 0.058 302)',  motif: 'spiral' },
  { id: 'uob-ladys-solitaire',     name: "UOB Lady's Solitaire",    issuer: 'UOB', group: 'UOB', band: 'paper', base: 'oklch(0.902 0.055 298)', motif: 'bloom' },
  { id: 'uob-prvi-miles-amex',     name: 'UOB PRVI Miles Amex',     issuer: 'UOB', group: 'UOB', band: 'ink',   base: 'oklch(0.285 0.012 250)', motif: 'sheen', twin: 'uob-prvi-miles' },
  { id: 'uob-prvi-miles-mastercard', name: 'UOB PRVI Miles Mastercard', issuer: 'UOB', group: 'UOB', band: 'ink', base: 'oklch(0.292 0.016 62)', motif: 'sheen', twin: 'uob-prvi-miles' },
  { id: 'uob-prvi-miles-visa',     name: 'UOB PRVI Miles Visa',     issuer: 'UOB', group: 'UOB', band: 'ink',   base: 'oklch(0.285 0.012 212)', motif: 'sheen', twin: 'uob-prvi-miles' },
  { id: 'uob-absolute',            name: 'UOB Absolute',            issuer: 'UOB', group: 'UOB', band: 'ink',   base: 'oklch(0.34 0.075 56)',   motif: 'sheen' },
  { id: 'uob-krisflyer',           name: 'UOB KrisFlyer',           issuer: 'UOB', group: 'UOB', band: 'paper', base: 'oklch(0.93 0.062 86)',   motif: 'sheen' },
  { id: 'uob-visa-infinite',       name: 'UOB Visa Infinite',       issuer: 'UOB', group: 'UOB', band: 'ink',   base: 'oklch(0.285 0.018 282)', motif: 'lace' },
  { id: 'uob-lazada',              name: 'UOB Lazada',              issuer: 'UOB', group: 'UOB', band: 'ink',   base: 'oklch(0.30 0.05 286)',   motif: 'dotgrid' },
  { id: 'uob-singtel',             name: 'UOB Singtel',             issuer: 'UOB', group: 'UOB', band: 'ink',   base: 'oklch(0.315 0.058 268)', motif: 'swirl' },
  { id: 'uob-visa-signature',      name: 'UOB Visa Signature',      issuer: 'UOB', group: 'UOB', band: 'ink',   base: 'oklch(0.322 0.03 128)',  motif: 'contour' },

  // --- HSBC ---
  { id: 'hsbc-revolution',     name: 'HSBC Revolution',     issuer: 'HSBC', group: 'HSBC', band: 'paper', base: 'oklch(0.955 0.009 28)',  motif: 'facet' },
  { id: 'hsbc-live-plus',      name: 'HSBC Live+',          issuer: 'HSBC', group: 'HSBC', band: 'ink',   base: 'oklch(0.30 0.078 22)',   motif: 'crossplane' },
  { id: 'hsbc-advance',        name: 'HSBC Advance',        issuer: 'HSBC', group: 'HSBC', band: 'ink',   base: 'oklch(0.315 0.07 22)',   motif: 'facet' },
  { id: 'hsbc-travelone',      name: 'HSBC TravelOne',      issuer: 'HSBC', group: 'HSBC', band: 'ink',   base: 'oklch(0.272 0.006 250)', motif: 'plain' },
  { id: 'hsbc-visa-infinite',  name: 'HSBC Visa Infinite',  issuer: 'HSBC', group: 'HSBC', band: 'ink',   base: 'oklch(0.275 0.014 250)', motif: 'facet' },

  // --- OCBC ---
  { id: 'ocbc-365',            name: 'OCBC 365',                  issuer: 'OCBC', group: 'OCBC', band: 'paper', base: 'oklch(0.955 0.016 26)',  motif: 'wordmark' },
  { id: 'ocbc-infinity',       name: 'OCBC Infinity',             issuer: 'OCBC', group: 'OCBC', band: 'ink',   base: 'oklch(0.28 0.012 200)',  motif: 'ripple' },
  { id: 'ocbc-90n-mastercard', name: 'OCBC 90°N Mastercard',      issuer: 'OCBC', group: 'OCBC', band: 'ink',   base: 'oklch(0.278 0.008 250)', motif: 'burst', twin: 'ocbc-90n' },
  { id: 'ocbc-90n-visa',       name: 'OCBC 90°N Visa',            issuer: 'OCBC', group: 'OCBC', band: 'ink',   base: 'oklch(0.28 0.008 250)',  motif: 'burst', twin: 'ocbc-90n' },
  { id: 'ocbc-rewards',        name: 'OCBC Rewards',              issuer: 'OCBC', group: 'OCBC', band: 'paper', base: 'oklch(0.935 0.03 292)',  motif: 'ripple' },
  { id: 'ocbc-nxt',            name: 'OCBC NXT',                  issuer: 'OCBC', group: 'OCBC', band: 'paper', base: 'oklch(0.956 0.02 236)',  motif: 'sheen' },
  { id: 'frank-by-ocbc',       name: 'FRANK by OCBC',             issuer: 'OCBC', group: 'OCBC', band: 'paper', base: 'oklch(0.945 0.004 250)', motif: 'panel' },
  { id: 'ocbc-ge-cashflo',     name: 'OCBC Great Eastern Cashflo', issuer: 'OCBC', group: 'OCBC', band: 'ink',  base: 'oklch(0.33 0.085 28)',   motif: 'emboss' },

  // --- Others ---
  { id: 'trust-cashback',      name: 'Trust Cashback',      issuer: 'Trust',   group: 'Others', band: 'paper', base: 'oklch(0.968 0.006 258)', motif: 'blob' },
  { id: 'maybank-xl',          name: 'Maybank XL',          issuer: 'Maybank', group: 'Others', band: 'paper', base: 'oklch(0.928 0.078 96)',  motif: 'rib' },
];

/** Display order for `group`, matching the reference sheet. */
export const GROUP_ORDER = ['DBS', 'Citi', 'UOB', 'HSBC', 'OCBC', 'Others'];

const BY_ID = new Map(CARDS.map((c) => [c.id, c]));

/** Strip everything that varies between how two systems spell one card name. */
function fold(s) {
  return String(s)
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const BY_NAME = new Map(CARDS.map((c) => [fold(c.name), c]));

/**
 * Look a card up by id, or by display name.
 *
 * Name matching is deliberately forgiving — an app's card list will not spell
 * things the way this catalogue does. It folds case, punctuation and
 * apostrophes, then falls back to the longest catalogue name contained in the
 * query (or containing it). Longest-match wins so that "UOB Lady's Solitaire"
 * never resolves to "UOB Lady's".
 *
 * @param {string} query An id or a display name.
 * @returns {object|null} The catalogue entry, or null if nothing matched.
 */
export function resolveCard(query) {
  if (!query) return null;

  const raw = String(query).trim();
  if (BY_ID.has(raw)) return BY_ID.get(raw);

  const folded = fold(raw);
  if (!folded) return null;
  if (BY_NAME.has(folded)) return BY_NAME.get(folded);

  let best = null;
  for (const card of CARDS) {
    const name = fold(card.name);
    if (folded.includes(name) || name.includes(folded)) {
      if (!best || name.length > fold(best.name).length) best = card;
    }
  }
  return best;
}

/** @returns {Array<{label: string, cards: Array<object>}>} Cards grouped for display. */
export function cardsByGroup() {
  return GROUP_ORDER.map((label) => ({
    label,
    cards: CARDS.filter((c) => c.group === label),
  }));
}
