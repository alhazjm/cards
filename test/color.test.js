/**
 * The colour module exists so the system's accessibility claim is measured
 * rather than asserted. That makes it load-bearing in an unusual way: a bug
 * here does not break a tile, it breaks the *proof* that tiles are readable,
 * and every contrast number in the repo becomes wrong at once.
 *
 * So these tests check it against values that are true independently of this
 * implementation — WCAG's own anchors, and the OKLab identities for pure black
 * and pure white.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  parseOklch,
  parseColor,
  oklchToSrgb,
  composite,
  relativeLuminance,
  contrastRatio,
} from '../src/color.js';

const close = (actual, expected, tol, msg) =>
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${msg || ''} expected ${actual} to be within ${tol} of ${expected}`
  );

describe('parseOklch', () => {
  test('parses the plain three-component form', () => {
    assert.deepEqual(parseOklch('oklch(0.3 0.05 250)'), { l: 0.3, c: 0.05, h: 250, alpha: 1 });
  });

  test('parses the slash-alpha form, as a number and as a percentage', () => {
    assert.deepEqual(parseOklch('oklch(0.3 0.05 250 / .5)'), {
      l: 0.3,
      c: 0.05,
      h: 250,
      alpha: 0.5,
    });
    assert.deepEqual(parseOklch('oklch(0.3 0.05 250 / 50%)'), {
      l: 0.3,
      c: 0.05,
      h: 250,
      alpha: 0.5,
    });
  });

  test('parses percentage lightness as a 0-1 fraction', () => {
    const p = parseOklch('oklch(50% 0.1 250)');
    assert.equal(p.l, 0.5);
    assert.equal(p.c, 0.1);
    assert.equal(p.h, 250);
  });

  test('tolerates extra whitespace and mixed case', () => {
    const p = parseOklch('  OKLCH( 0.955  0.005  250 )  ');
    assert.equal(p.l, 0.955);
    assert.equal(p.h, 250);
  });

  test('returns null rather than guessing at anything else', () => {
    for (const junk of ['#fff', 'rgb(1,2,3)', 'oklch(0.3 0.05)', 'not a colour', '']) {
      assert.equal(parseOklch(junk), null, `${JSON.stringify(junk)} should not parse as oklch`);
    }
  });
});

describe('oklchToSrgb', () => {
  // L 0 and L 1 at zero chroma are the two points where OKLab is exact by
  // definition, so they catch a transposed matrix coefficient immediately.
  test('round-trips the achromatic anchors', () => {
    const black = oklchToSrgb({ l: 0, c: 0, h: 0 });
    close(black.r, 0, 1e-6, 'black r');
    close(black.g, 0, 1e-6, 'black g');
    close(black.b, 0, 1e-6, 'black b');

    const white = oklchToSrgb({ l: 1, c: 0, h: 0 });
    close(white.r, 255, 1e-6, 'white r');
    close(white.g, 255, 1e-6, 'white g');
    close(white.b, 255, 1e-6, 'white b');
  });

  test('a mid grey stays grey and lands where sRGB puts it', () => {
    const grey = oklchToSrgb({ l: 0.5, c: 0, h: 0 });
    close(grey.r, grey.g, 1e-9, 'grey is not neutral');
    close(grey.g, grey.b, 1e-9, 'grey is not neutral');
    // OKLab L 0.5 is a substantially darker grey than sRGB's 50%, which is the
    // whole reason the bands are specified in OKLCH.
    close(grey.r, 99.09, 0.05, 'mid grey');
  });

  test('in-gamut colours are not flagged as clipped', () => {
    for (const c of ['oklch(0.30 0.038 16)', 'oklch(0.955 0.005 250)', 'oklch(0.90 0.058 302)']) {
      assert.equal(oklchToSrgb(parseOklch(c)).clipped, false, `${c} should be in gamut`);
    }
  });

  test('an out-of-gamut colour is flagged and pulled back into range', () => {
    const out = oklchToSrgb({ l: 0.9, c: 0.4, h: 250 });
    assert.equal(out.clipped, true);
    for (const ch of ['r', 'g', 'b']) {
      assert.ok(out[ch] >= 0 && out[ch] <= 255, `channel ${ch} was not clamped: ${out[ch]}`);
    }
  });
});

describe('contrastRatio', () => {
  test('white on black is the WCAG maximum of 21:1', () => {
    close(contrastRatio('#fff', '#000'), 21, 1e-9);
    close(contrastRatio('rgb(255,255,255)', 'rgb(0,0,0)'), 21, 1e-9);
  });

  test('a colour against itself is 1:1', () => {
    for (const c of ['#000', '#fff', 'oklch(0.3 0.05 250)', 'rgb(120 40 200)']) {
      close(contrastRatio(c, c), 1, 1e-9, c);
    }
  });

  test('is symmetric for opaque colours', () => {
    const pairs = [
      ['oklch(0.30 0.038 16)', '#fff'],
      ['oklch(0.949 0.005 250)', 'oklch(0.18 0.02 258)'],
      ['rgb(12 40 90)', '#c8c8c8'],
    ];
    for (const [a, b] of pairs) {
      close(contrastRatio(a, b), contrastRatio(b, a), 1e-12, `${a} vs ${b}`);
    }
  });

  // Argument order stops being cosmetic as soon as alpha is involved: the first
  // argument is composited *over* the second, so swapping them asks a different
  // question. Every call in this library passes the text token first.
  test('is directional when the foreground is translucent', () => {
    const base = 'oklch(0.30 0.038 16)';
    const token = 'rgba(255,255,255,.8)';
    assert.notEqual(contrastRatio(token, base), contrastRatio(base, token));
  });

  // The system's label tokens are translucent white, so this path is not an
  // edge case — it is how almost every Ink-band number is measured.
  test('resolves a translucent foreground against the given background', () => {
    const base = 'oklch(0.30 0.038 16)';
    const opaque = contrastRatio('rgba(255,255,255,1)', base);
    const faded = contrastRatio('rgba(255,255,255,.8)', base);

    assert.ok(faded < opaque, 'dropping alpha must lower contrast');
    assert.ok(faded > 1, 'a translucent white on a dark base is still readable');
    close(opaque, 13.86, 0.01, 'opaque white on the Live Fresh base');
    close(faded, 9.41, 0.01, '80% white on the Live Fresh base');
  });

  test('a fully transparent foreground collapses to the background', () => {
    close(contrastRatio('rgba(255,255,255,0)', '#000'), 1, 1e-9);
  });

  test('returns NaN when either side is unparseable, rather than a wrong number', () => {
    assert.ok(Number.isNaN(contrastRatio('nonsense', '#000')));
    assert.ok(Number.isNaN(contrastRatio('#000', 'nonsense')));
  });
});

describe('parseColor', () => {
  test('handles 3-, 4-, 6- and 8-digit hex', () => {
    assert.deepEqual(parseColor('#abc'), { r: 170, g: 187, b: 204, a: 1 });
    assert.deepEqual(parseColor('#aabbcc'), { r: 170, g: 187, b: 204, a: 1 });

    const short = parseColor('#abcd');
    assert.deepEqual([short.r, short.g, short.b], [170, 187, 204]);
    close(short.a, 221 / 255, 1e-9, '#abcd alpha');

    const long = parseColor('#aabbccdd');
    assert.deepEqual([long.r, long.g, long.b], [170, 187, 204]);
    close(long.a, 221 / 255, 1e-9, '#aabbccdd alpha');

    assert.equal(parseColor('#ABC').r, 170, 'hex must be case-insensitive');
  });

  test('handles rgb()/rgba() in both the comma and the space spelling', () => {
    assert.deepEqual(parseColor('rgb(1,2,3)'), { r: 1, g: 2, b: 3, a: 1 });
    assert.deepEqual(parseColor('rgba(1,2,3,.25)'), { r: 1, g: 2, b: 3, a: 0.25 });
    assert.deepEqual(parseColor('rgb(1 2 3)'), { r: 1, g: 2, b: 3, a: 1 });
    assert.deepEqual(parseColor('rgb(1 2 3 / 0.25)'), { r: 1, g: 2, b: 3, a: 0.25 });
  });

  test('routes oklch() through the gamut conversion and keeps its alpha', () => {
    const c = parseColor('oklch(0.30 0.038 16 / .5)');
    assert.equal(c.a, 0.5);
    assert.equal(c.clipped, false);
    assert.ok(c.r > c.b, 'a warm hue should have more red than blue');
  });

  test('returns null for junk', () => {
    // Named CSS colours other than the three the module special-cases are junk
    // as far as this library is concerned: it only ever has to read colours it
    // emitted itself.
    for (const junk of ['', 'not-a-colour', 'chartreuse', '#ab', 'rgb(', 'oklch']) {
      assert.equal(parseColor(junk), null, `${JSON.stringify(junk)} should not parse`);
    }
  });
});

describe('composite and relativeLuminance', () => {
  test('compositing at alpha 1 and 0 returns the two endpoints', () => {
    const fg = { r: 255, g: 255, b: 255, a: 1 };
    const bg = { r: 10, g: 20, b: 30 };
    assert.deepEqual(composite(fg, bg), { r: 255, g: 255, b: 255 });
    assert.deepEqual(composite({ ...fg, a: 0 }, bg), { r: 10, g: 20, b: 30 });
  });

  test('compositing at alpha .5 lands halfway', () => {
    const mid = composite({ r: 200, g: 100, b: 0, a: 0.5 }, { r: 0, g: 0, b: 100 });
    assert.deepEqual(mid, { r: 100, g: 50, b: 50 });
  });

  test('relative luminance matches the WCAG endpoints', () => {
    close(relativeLuminance({ r: 0, g: 0, b: 0 }), 0, 1e-12);
    close(relativeLuminance({ r: 255, g: 255, b: 255 }), 1, 1e-12);
    // Green carries most of the luminance in the WCAG weighting.
    const g = relativeLuminance({ r: 0, g: 255, b: 0 });
    const r = relativeLuminance({ r: 255, g: 0, b: 0 });
    const b = relativeLuminance({ r: 0, g: 0, b: 255 });
    assert.ok(g > r && r > b, 'WCAG luminance weighting is green > red > blue');
  });
});
