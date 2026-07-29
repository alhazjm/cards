/**
 * The recipe, as an executable check.
 *
 * "Adding card 48" is supposed to take ten minutes with nothing to re-test.
 * That is only true if the rules are enforced somewhere. This is that
 * somewhere: `validateCard` checks rules 01-03 and the contrast floors for a
 * single card, `validateCatalog` checks rule 05, which is a property of the
 * set rather than of any one card.
 */

import { MOTIFS } from './motifs.js';
import { BAND_RANGES, MAX_CHROMA, LABEL_ROLES, tokensFor } from './tokens.js';
import { ACHROMATIC_CHROMA } from './catalog.js';
import { parseOklch, oklchToSrgb, contrastRatio } from './color.js';

/**
 * WCAG floors the system commits to. `label` covers title/detail/muted/faint;
 * `strong` is held higher because it is the role a consumer reaches for when
 * setting a large number, which is where low contrast hurts most.
 */
export const CONTRAST_FLOORS = { label: 4.5, strong: 7 };

/**
 * Check one card against rules 01, 02, 03 and the contrast floors.
 *
 * The base colour is measured *flat*, with no motif over it. That is sound
 * rather than a shortcut: rule 04 washes the text column in the base colour,
 * so the pixels behind every glyph are the base and nothing else, at any motif
 * strength. This is the whole reason the system does not need per-card
 * contrast checking at each strength setting.
 *
 * @param {{id?: string, band: string, base: string, motif: string}} card
 * @returns {{ok: boolean, errors: string[], warnings: string[], contrast: Record<string, number>}}
 */
export function validateCard(card) {
  const errors = [];
  const warnings = [];
  const contrast = {};
  const label = (card && (card.id || card.name)) || '(unnamed)';

  const band = card && card.band;
  if (band !== 'ink' && band !== 'paper') {
    errors.push(`${label}: band must be "ink" or "paper", got ${JSON.stringify(band)}`);
    return { ok: false, errors, warnings, contrast };
  }

  if (!MOTIFS.includes(card.motif)) {
    errors.push(`${label}: motif "${card.motif}" is not in the library (rule 03)`);
  }

  const oklch = parseOklch(card.base);
  if (!oklch) {
    errors.push(`${label}: base must be an oklch() colour, got ${JSON.stringify(card.base)}`);
    return { ok: false, errors, warnings, contrast };
  }

  const range = BAND_RANGES[band];
  if (oklch.l < range.minL - 1e-9 || oklch.l > range.maxL + 1e-9) {
    errors.push(
      `${label}: rule 01 — L ${oklch.l} is outside the ${band} band (${range.minL}-${range.maxL})`
    );
  }

  if (oklch.c > MAX_CHROMA + 1e-9) {
    errors.push(`${label}: rule 02 — chroma ${oklch.c} exceeds the ${MAX_CHROMA} ceiling`);
  }

  // Not an error. The sheet documents this as a known ceiling: violet and blue
  // simply run out of sRGB near the top of the Paper band, and the fix is to
  // sit the card at the band floor, which is a design call, not a bug.
  if (oklchToSrgb(oklch).clipped) {
    warnings.push(`${label}: base is outside sRGB and will be clipped on screen`);
  }

  // Every role is measured, including the ones the shipped tile does not
  // render — an app that uses `strong` for its own headline is relying on this
  // check just as much as the tile is.
  const t = tokensFor(band);
  for (const role of LABEL_ROLES) {
    const ratio = contrastRatio(t[role], card.base);
    contrast[role] = Math.round(ratio * 100) / 100;
    if (ratio < CONTRAST_FLOORS.label) {
      errors.push(
        `${label}: ${role} contrast ${ratio.toFixed(2)}:1 is below the ${CONTRAST_FLOORS.label}:1 floor`
      );
    }
  }

  const strong = contrastRatio(t.strong, card.base);
  contrast.strong = Math.round(strong * 100) / 100;
  if (strong < CONTRAST_FLOORS.strong) {
    errors.push(
      `${label}: strong contrast ${strong.toFixed(2)}:1 is below the ${CONTRAST_FLOORS.strong}:1 floor`
    );
  }

  return { ok: errors.length === 0, errors, warnings, contrast };
}

/**
 * Check rule 05 across a whole set: within one band, no two achromatic cards
 * may share a motif family, because for those hue carries almost nothing and
 * the motif is the only cue left.
 *
 * Cards in the same `twin` group are collapsed to one entry first — network
 * twins are one artwork issued several times and are *supposed* to share.
 * Comparison is per band because a Paper card and an Ink card are already
 * separated by the largest cue the system has.
 *
 * @param {Array<object>} cards
 * @returns {{ok: boolean, errors: string[], warnings: string[]}}
 */
export function validateCatalog(cards) {
  const errors = [];
  const warnings = [];

  const seenIds = new Set();
  for (const c of cards) {
    if (seenIds.has(c.id)) errors.push(`duplicate card id "${c.id}"`);
    seenIds.add(c.id);
    const r = validateCard(c);
    errors.push(...r.errors);
    warnings.push(...r.warnings);
  }

  /** @type {Map<string, string[]>} `${band}|${motif}` -> distinct owners */
  const achromatic = new Map();
  for (const c of cards) {
    const oklch = parseOklch(c.base);
    if (!oklch || oklch.c > ACHROMATIC_CHROMA) continue;
    const key = `${c.band}|${c.motif}`;
    const owner = c.twin || c.id;
    const owners = achromatic.get(key) || [];
    if (!owners.includes(owner)) owners.push(owner);
    achromatic.set(key, owners);
  }

  for (const [key, owners] of achromatic) {
    if (owners.length > 1) {
      const [band, motif] = key.split('|');
      errors.push(
        `rule 05 — achromatic ${band} cards share the "${motif}" motif: ${owners.join(', ')}`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}
