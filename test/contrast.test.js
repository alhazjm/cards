/**
 * The headline guarantee, measured.
 *
 * The system's central claim is that contrast is a property of the *band*, not
 * something re-checked per card: because the base sits in a narrow lightness
 * window (rule 01) with chroma capped (rule 02), and because the text column is
 * washed flat in that same base (rule 04), one fixed set of text tokens clears
 * AA on every label and 7:1 on `strong` — for all 47 cards, at any motif
 * strength.
 *
 * That argument has premises, and this file tests the premises as well as the
 * conclusion. If a future card sits outside its band or over the chroma cap,
 * the conclusion may still hold by luck; the premise test is what catches it.
 *
 * The shipped tile renders only two of these roles. The rest are measured
 * anyway, because they are handed to consumers as known-safe values and an app
 * that sets its own headline in `strong` is relying on this file exactly as
 * much as the tile is.
 *
 * Measuring the flat base with no motif over it is sound rather than a
 * shortcut: rule 04 guarantees the pixels behind every glyph are the base and
 * nothing else. `test/card.test.js` is what holds that guarantee up.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { CARDS } from '../src/catalog.js';
import { ROLES, LABEL_ROLES, BAND_RANGES, MAX_CHROMA, tokensFor } from '../src/tokens.js';
import { contrastRatio, parseOklch } from '../src/color.js';
import { CONTRAST_FLOORS, validateCard } from '../src/validate.js';

/**
 * Measured headroom, pinned so erosion is visible.
 *
 * Worst label across the catalogue: 6.45:1 (uob-ladys, on `muted` and `faint`,
 * which share a token) against a 4.5 floor. Worst `strong`: 11.99:1
 * (citi-cash-back-plus) against a 7 floor. A new card is allowed to be the new
 * worst case, but not to spend the margin — dropping below these means the
 * system is closer to failing than it was, and that should be a decision rather
 * than a side effect.
 */
const PINNED_WORST_LABEL = 6.4;
const PINNED_WORST_STRONG = 11.9;

function ratios(card) {
  const t = tokensFor(card.band);
  const out = {};
  for (const role of ROLES) out[role] = contrastRatio(t[role], card.base);
  return out;
}

describe('the role split the floors are applied through', () => {
  // `strong` is the only role held above 4.5, so LABEL_ROLES has to be exactly
  // ROLES minus that one. A role added to ROLES but not to LABEL_ROLES would be
  // shipped as a known-safe token while never being measured against anything.
  test('LABEL_ROLES is every role except strong', () => {
    assert.deepEqual([...LABEL_ROLES].sort(), ROLES.filter((r) => r !== 'strong').sort());
    assert.ok(!LABEL_ROLES.includes('strong'), 'strong is held to its own, higher floor');
    assert.ok(ROLES.includes('strong'));
  });

  test('both bands define a token for every role', () => {
    for (const band of ['ink', 'paper']) {
      const t = tokensFor(band);
      for (const role of ROLES) {
        assert.equal(typeof t[role], 'string', `${band}.${role} is not a colour`);
        assert.ok(t[role].length > 0, `${band}.${role} is empty`);
      }
    }
  });

  test('the floors are the two documented numbers', () => {
    assert.deepEqual(CONTRAST_FLOORS, { label: 4.5, strong: 7 });
  });
});

describe('the contrast guarantee, card by card', () => {
  // Asserted per card rather than in aggregate so a failure names the card that
  // broke, not just "something in the catalogue".
  for (const card of CARDS) {
    test(`${card.id} (${card.band}) clears every floor`, () => {
      const r = ratios(card);

      for (const role of LABEL_ROLES) {
        assert.ok(
          Number.isFinite(r[role]),
          `${card.id}: ${role} did not measure — base "${card.base}" may be unparseable`
        );
        assert.ok(
          r[role] >= CONTRAST_FLOORS.label,
          `${card.id}: ${role} is ${r[role].toFixed(2)}:1, below the ${CONTRAST_FLOORS.label}:1 label floor`
        );
      }

      assert.ok(
        r.strong >= CONTRAST_FLOORS.strong,
        `${card.id}: strong is ${r.strong.toFixed(2)}:1, below the ${CONTRAST_FLOORS.strong}:1 floor`
      );
    });
  }
});

describe('catalogue-wide headroom', () => {
  const worst = { label: { ratio: Infinity }, strong: { ratio: Infinity } };
  for (const card of CARDS) {
    const r = ratios(card);
    for (const role of LABEL_ROLES) {
      if (r[role] < worst.label.ratio) worst.label = { ratio: r[role], id: card.id, role };
    }
    if (r.strong < worst.strong.ratio) worst.strong = { ratio: r.strong, id: card.id, role: 'strong' };
  }

  test('the worst label in the catalogue keeps its measured headroom', () => {
    assert.ok(
      worst.label.ratio >= PINNED_WORST_LABEL,
      `worst label contrast fell to ${worst.label.ratio.toFixed(2)}:1 ` +
        `(${worst.label.id}, ${worst.label.role}); the pinned floor is ${PINNED_WORST_LABEL}:1`
    );
  });

  test('the worst strong in the catalogue keeps its measured headroom', () => {
    assert.ok(
      worst.strong.ratio >= PINNED_WORST_STRONG,
      `worst strong contrast fell to ${worst.strong.ratio.toFixed(2)}:1 ` +
        `(${worst.strong.id}); the pinned floor is ${PINNED_WORST_STRONG}:1`
    );
  });

  test('strong is always the highest-contrast role on a tile', () => {
    // It is the role a consumer reaches for when setting a large number. If a
    // quieter role ever out-contrasts it, the token set has been edited without
    // re-checking the hierarchy, and `strong` has stopped meaning anything.
    for (const card of CARDS) {
      const r = ratios(card);
      for (const role of LABEL_ROLES) {
        assert.ok(
          r.strong >= r[role] - 1e-9,
          `${card.id}: ${role} (${r[role].toFixed(2)}) out-contrasts strong (${r.strong.toFixed(2)})`
        );
      }
    }
  });
});

describe('validateCard reports the same measurements', () => {
  // The validator is what a consumer adding card 48 runs, so its report has to
  // agree with the numbers above rather than be a second, drifting opinion.
  test('the contrast report is keyed by role name and covers every role', () => {
    const card = CARDS[0];
    const { contrast } = validateCard(card);
    assert.deepEqual(Object.keys(contrast).sort(), [...ROLES].sort());
  });

  test('every reported ratio matches a direct measurement, for all 47 cards', () => {
    for (const card of CARDS) {
      const { ok, contrast } = validateCard(card);
      assert.equal(ok, true, `${card.id} does not validate`);
      const r = ratios(card);
      for (const role of ROLES) {
        assert.ok(
          Math.abs(contrast[role] - r[role]) <= 0.005,
          `${card.id}: validateCard reports ${role} as ${contrast[role]}, measured ${r[role].toFixed(2)}`
        );
      }
    }
  });
});

describe('the premises the guarantee rests on', () => {
  // Rule 01. Two bands only. A card between them would sit where neither token
  // set is safe, and the per-card tests above would be the only thing that
  // noticed — after the fact.
  test('every base sits inside its band’s lightness window', () => {
    for (const card of CARDS) {
      const { l } = parseOklch(card.base);
      const range = BAND_RANGES[card.band];
      assert.ok(range, `${card.id}: band "${card.band}" has no defined range`);
      assert.ok(
        l >= range.minL - 1e-9 && l <= range.maxL + 1e-9,
        `${card.id}: L ${l} is outside the ${card.band} band (${range.minL}–${range.maxL})`
      );
    }
  });

  // Rule 02. Hue survives, saturation does not: chroma is what actually moves a
  // base far enough to threaten the fixed token set.
  test('every base is at or under the chroma ceiling', () => {
    for (const card of CARDS) {
      const { c } = parseOklch(card.base);
      assert.ok(
        c <= MAX_CHROMA + 1e-9,
        `${card.id}: chroma ${c} exceeds the ${MAX_CHROMA} ceiling`
      );
    }
  });

  test('both bands are actually populated', () => {
    // Otherwise "for both bands" above would be a statement about one band.
    const counts = { ink: 0, paper: 0 };
    for (const card of CARDS) counts[card.band] += 1;
    assert.ok(counts.ink > 0 && counts.paper > 0, `bands are not both populated: ${JSON.stringify(counts)}`);
  });

  // The bands are supposed to be far apart, with nothing between them. This is
  // the "never a third band" rule expressed as a gap.
  test('the two bands do not overlap or touch', () => {
    assert.ok(
      BAND_RANGES.ink.maxL < BAND_RANGES.paper.minL,
      'the Ink and Paper bands must stay separated — a third band is not allowed'
    );
  });
});
