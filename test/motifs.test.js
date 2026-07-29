/**
 * Rule 03 — "motif as lightness only" — is the rule most likely to be broken by
 * accident, because breaking it looks like an improvement: someone tints a
 * motif to "match the card better" and the tile stops being safe for text.
 *
 * The rule is mechanical, so it is tested mechanically. Rather than eyeballing
 * 23 families, these tests parse every colour and every alpha out of every
 * family in both bands and assert the two properties the rule actually claims:
 * only the band's own achromatic mark colour is ever emitted, and no mark is
 * ever opaque enough to fight type.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { MOTIFS, BANDS, MOTIF_FAMILIES, motifImage, motifSize } from '../src/motifs.js';

/** The only two mark colours the system permits, as "r,g,b" triplets. */
const INK_MARK = '255,255,255';
const PAPER_MARK = '15,20,32';

const RGBA_RE = /rgba\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9.eE+-]+)\)/g;
const STROKE_COLOR_RE = /stroke='%23([0-9a-fA-F]{6})'/g;
const STROKE_OPACITY_RE = /stroke-opacity='([0-9.eE+-]+)'/g;

function hexTriplet(hex) {
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');
}

/**
 * Every paint operation in one family's CSS, as colour triplets and alphas.
 * `chevron` paints through an SVG stroke rather than a gradient, so both
 * spellings are collected — a rule that only covered `rgba()` would miss it.
 */
function paint(kind, band, strength) {
  const css = motifImage(kind, band, strength);
  const colours = [];
  const alphas = [];

  for (const m of css.matchAll(RGBA_RE)) {
    colours.push(`${m[1]},${m[2]},${m[3]}`);
    alphas.push(Number(m[4]));
  }
  for (const m of css.matchAll(STROKE_COLOR_RE)) colours.push(hexTriplet(m[1]));
  for (const m of css.matchAll(STROKE_OPACITY_RE)) alphas.push(Number(m[1]));

  return { css, colours, alphas };
}

/** All marks across the whole library, at one strength. */
function libraryPaint(strength) {
  const colours = [];
  const alphas = [];
  for (const kind of MOTIFS) {
    for (const band of BANDS) {
      const p = paint(kind, band, strength);
      colours.push(...p.colours.map((c) => ({ kind, band, colour: c })));
      alphas.push(...p.alphas.map((a) => ({ kind, band, alpha: a })));
    }
  }
  return { colours, alphas };
}

/**
 * The base alphas the library is authored at, recovered by rendering at
 * strength 1.
 */
const BASE_ALPHAS = libraryPaint(1).alphas.map((a) => a.alpha);
const MAX_BASE_ALPHA = Math.max(...BASE_ALPHAS);
const MIN_BASE_ALPHA = Math.min(...BASE_ALPHAS);

/**
 * The rule-03 bounds, as ABSOLUTE literals.
 *
 * These were previously derived from the library itself, which made the
 * ceiling tests unfalsifiable: brightening a family moved the ceiling along
 * with it, so a family could be re-authored 2.6x brighter and the suite stayed
 * green. Rule 03 is a claim about how dark a motif is allowed to get, so the
 * bound has to come from outside the thing being measured.
 *
 * 0.11 is `brush`'s single sweep, the loudest mark in the library; 0.03 is
 * `plain`. Raising either is a deliberate design decision that should require
 * editing this file.
 */
const AUTHORED_FLOOR = 0.03;
const AUTHORED_CEILING = 0.11;

const DEFAULT_STRENGTH = 1.5;
const MAX_STRENGTH = 1.8;
const EPS = 1e-9;

describe('the family library', () => {
  test('MOTIFS holds 23 unique family ids', () => {
    assert.equal(MOTIFS.length, 23);
    assert.equal(new Set(MOTIFS).size, 23, 'a family id is duplicated in MOTIFS');
    assert.ok(MOTIFS.includes('plain'), 'the documented fallback family must exist');
  });

  // The invariant, not the count: MOTIFS is what `validate.js` checks a card's
  // motif against, MOTIF_FAMILIES is what a picker UI renders. A family added
  // to one and not the other is either invisible or unusable, and nothing else
  // in the codebase would notice.
  test('MOTIF_FAMILIES covers exactly the same set as MOTIFS', () => {
    const ids = MOTIF_FAMILIES.map((f) => f.id);
    assert.equal(new Set(ids).size, ids.length, 'a family id is duplicated in MOTIF_FAMILIES');
    assert.deepEqual([...ids].sort(), [...MOTIFS].sort());
  });

  test('every family entry is renderable metadata', () => {
    for (const f of MOTIF_FAMILIES) {
      assert.ok(f.label && f.label.length > 0, `${f.id}: missing label`);
      assert.ok(BANDS.includes(f.band), `${f.id}: band "${f.band}" is not a real band`);
      assert.match(f.swatchBase, /^oklch\(/, `${f.id}: swatchBase must be an oklch() colour`);
    }
  });

  test('BANDS is exactly the two documented bands', () => {
    assert.deepEqual(BANDS, ['ink', 'paper']);
  });
});

describe('motifImage output', () => {
  test('every family in every band produces a non-empty CSS value', () => {
    for (const kind of MOTIFS) {
      for (const band of BANDS) {
        const css = motifImage(kind, band);
        assert.equal(typeof css, 'string', `${kind}/${band} did not return a string`);
        assert.ok(css.length > 0, `${kind}/${band} returned an empty value`);
        assert.ok(
          /gradient|url\(/.test(css),
          `${kind}/${band} is not a usable background-image: ${css}`
        );
      }
    }
  });

  // Guards the guard: if the extraction regexes ever stop matching, the rule-03
  // assertions below would pass over an empty list and prove nothing.
  test('every family emits at least one measurable mark', () => {
    for (const kind of MOTIFS) {
      for (const band of BANDS) {
        const p = paint(kind, band, DEFAULT_STRENGTH);
        assert.ok(p.alphas.length > 0, `${kind}/${band}: no alpha could be extracted`);
        assert.equal(
          p.colours.length,
          p.alphas.length,
          `${kind}/${band}: every mark must carry both a colour and an alpha`
        );
      }
    }
  });
});

describe('rule 03 — motif as lightness only', () => {
  test('ink marks are pure white and paper marks are pure near-black', () => {
    for (const { kind, band, colour } of libraryPaint(DEFAULT_STRENGTH).colours) {
      const expected = band === 'ink' ? INK_MARK : PAPER_MARK;
      assert.equal(
        colour,
        expected,
        `${kind}/${band} paints rgb(${colour}) — rule 03 allows only rgb(${expected}), no hue`
      );
    }
  });

  test('no mark at the 1.5 default exceeds the absolute ceiling', () => {
    const ceiling = AUTHORED_CEILING * DEFAULT_STRENGTH; // 0.165
    for (const { kind, band, alpha } of libraryPaint(DEFAULT_STRENGTH).alphas) {
      assert.ok(alpha > 0, `${kind}/${band}: a visible motif must not render at alpha 0`);
      assert.ok(
        alpha <= ceiling + EPS,
        `${kind}/${band}: alpha ${alpha} exceeds ${ceiling} at the default strength`
      );
    }
  });

  test('no mark at the 1.8 maximum exceeds the absolute ceiling', () => {
    const ceiling = AUTHORED_CEILING * MAX_STRENGTH; // 0.198
    for (const { kind, band, alpha } of libraryPaint(MAX_STRENGTH).alphas) {
      assert.ok(
        alpha <= ceiling + EPS,
        `${kind}/${band}: alpha ${alpha} exceeds ${ceiling} at maximum strength`
      );
    }
  });

  test('the authored range matches the documented one', () => {
    assert.equal(MIN_BASE_ALPHA, AUTHORED_FLOOR);
    assert.equal(MAX_BASE_ALPHA, AUTHORED_CEILING);
    assert.ok(Math.abs(AUTHORED_CEILING * DEFAULT_STRENGTH - 0.165) < EPS);
    assert.ok(Math.abs(AUTHORED_CEILING * MAX_STRENGTH - 0.198) < EPS);
  });

  /*
   * Pins the whole authored alpha multiset, not just its two ends. Without
   * this, any of the 16 interior values could be re-authored freely — the
   * ceiling test would still pass because it only bounds the top. Rule 03 is
   * about the library staying quiet as a whole, so the whole set is the
   * invariant. If you deliberately re-author a family, update this list; that
   * edit is the review signal.
   */
  test('the distinct authored alphas are exactly the documented set', () => {
    const distinct = [...new Set(BASE_ALPHAS)].sort((a, b) => a - b);
    assert.deepEqual(distinct, [
      0.03, 0.04, 0.042, 0.045, 0.05, 0.055, 0.058, 0.06, 0.062,
      0.065, 0.07, 0.075, 0.08, 0.085, 0.09, 0.095, 0.1, 0.11,
    ]);
  });

  test('alpha scales linearly with strength', () => {
    // Half strength must be half alpha, family by family — the strength control
    // is a multiplier, not a curve.
    const half = libraryPaint(0.5).alphas;
    const full = libraryPaint(1).alphas;
    assert.equal(half.length, full.length);
    for (let i = 0; i < half.length; i += 1) {
      assert.ok(
        Math.abs(half[i].alpha - full[i].alpha / 2) < 1e-4,
        `${half[i].kind}/${half[i].band}: ${half[i].alpha} is not half of ${full[i].alpha}`
      );
    }
  });
});

describe('the strength control', () => {
  test('strength 0 zeroes every alpha but still returns a valid value', () => {
    for (const { kind, band, alpha } of libraryPaint(0).alphas) {
      assert.equal(alpha, 0, `${kind}/${band} still paints at strength 0`);
    }
    assert.ok(motifImage('facet', 'ink', 0).length > 0);
  });

  test('strength is clamped at 1.8', () => {
    for (const kind of MOTIFS) {
      for (const band of BANDS) {
        assert.equal(
          motifImage(kind, band, 5),
          motifImage(kind, band, MAX_STRENGTH),
          `${kind}/${band}: strength 5 should be identical to strength 1.8`
        );
      }
    }
  });

  // Garbage in must not throw: the strength control is wired to a range input
  // on the reference page, and a half-typed number arrives as NaN.
  test('negative, NaN and non-numeric strengths are treated as 0', () => {
    const zero = motifImage('ripple', 'ink', 0);
    for (const bad of [-1, -0.5, NaN, 'nonsense', null, {}]) {
      assert.doesNotThrow(() => motifImage('ripple', 'ink', bad));
      assert.equal(
        motifImage('ripple', 'ink', bad),
        zero,
        `strength ${String(bad)} should collapse to 0`
      );
    }
  });

  test('an omitted strength is the 1.5 default', () => {
    assert.equal(motifImage('ripple', 'ink'), motifImage('ripple', 'ink', DEFAULT_STRENGTH));
    assert.equal(
      motifImage('ripple', 'ink', undefined),
      motifImage('ripple', 'ink', DEFAULT_STRENGTH)
    );
  });
});

describe('unknown families', () => {
  // A card whose motif was renamed must still render, because the alternative
  // is a blank tile in a finance UI. Falling back to `plain` is the documented
  // behaviour.
  test('an unknown motif id falls back to plain rather than throwing', () => {
    for (const band of BANDS) {
      assert.equal(motifImage('no-such-family', band), motifImage('plain', band));
      assert.equal(motifImage(undefined, band), motifImage('plain', band));
      assert.equal(motifImage('', band), motifImage('plain', band));
    }
  });

  test('an unknown band paints the paper mark', () => {
    // `band === 'ink'` is the only branch, so anything else is paper. Dark
    // marks on an unknown surface is the safer default of the two.
    const p = paint('facet', 'not-a-band', DEFAULT_STRENGTH);
    for (const colour of p.colours) assert.equal(colour, PAPER_MARK);
  });
});

describe('motifSize', () => {
  // Only the two genuinely tiled families pin a size; pinning a size on a
  // once-drawn family would repeat it across the crest box.
  test('the two tiled families pin their tile size', () => {
    assert.equal(motifSize('dotgrid'), '11px 11px');
    assert.equal(motifSize('chevron'), '22px 15px');
  });

  test('every other family tiles at auto', () => {
    for (const kind of MOTIFS) {
      if (kind === 'dotgrid' || kind === 'chevron') continue;
      assert.equal(motifSize(kind), 'auto', `${kind} should not pin a background-size`);
    }
    assert.equal(motifSize('no-such-family'), 'auto');
  });
});

describe('the chevron data URL', () => {
  // The one family that ships an SVG. A raw '#' terminates a URL at the
  // fragment, and a raw '<' is not a valid URL character — either mistake
  // produces a data: URL that silently renders nothing, in one family only.
  test('is percent-encoded so it survives a CSS url() token', () => {
    for (const band of BANDS) {
      const css = motifImage('chevron', band);
      assert.ok(css.startsWith('url("data:image/svg+xml,'), 'chevron must be a data: URL');
      assert.ok(!css.includes('#'), `chevron/${band} contains a raw '#'`);
      assert.ok(!css.includes('<'), `chevron/${band} contains a raw '<'`);
      assert.ok(!css.includes('>'), `chevron/${band} contains a raw '>'`);
      assert.ok(css.includes('%3Csvg'), 'the svg element must be encoded');
      assert.ok(css.includes('%23'), 'the stroke colour must be an encoded hex');
      // Quoted url() tokens permit spaces, so the SVG attributes and path data
      // are left readable on purpose; only the URL-significant characters are
      // encoded.
      assert.equal(css.split('"').length, 3, 'the URL must be wrapped in exactly one quote pair');
    }
  });

  test('its stroke colour matches the band mark used by every other family', () => {
    assert.equal(paint('chevron', 'ink', 1).colours[0], INK_MARK);
    assert.equal(paint('chevron', 'paper', 1).colours[0], PAPER_MARK);
  });
});
