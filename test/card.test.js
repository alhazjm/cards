/**
 * Tile composition. Two things are worth testing here and they are different in
 * kind:
 *
 *   - the contracts a consumer codes against (the twelve custom properties, the
 *     four layer strings, the clamps, the degradation path), and
 *   - the coupling between `GEOMETRY` in the JS and `css/cards.css`, which
 *     nothing else in the repo enforces. The two consumption paths are supposed
 *     to draw the same tile; the only thing stopping them drifting apart is the
 *     last describe block in this file.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  GEOMETRY,
  cardCssVars,
  cardCssText,
  cardStyles,
  crestMaskFor,
  toTransparent,
} from '../src/card.js';
import { motifImage, motifSize } from '../src/motifs.js';
import { INK, PAPER } from '../src/tokens.js';

const HERE = dirname(fileURLToPath(import.meta.url));

const INK_CARD = { id: 'ink', band: 'ink', base: 'oklch(0.30 0.038 16)', motif: 'brush' };
const PAPER_CARD = { id: 'paper', band: 'paper', base: 'oklch(0.949 0.005 250)', motif: 'chevron' };

/** The surface layers — everything that paints the tile itself. */
const SURFACE_VARS = ['--mc-base', '--mc-base-fade', '--mc-motif', '--mc-motif-size', '--mc-scrim'];

/** The two text roles the shipped tile actually renders: name, and last four. */
const TILE_TEXT_VARS = ['--mc-t-title', '--mc-t-detail'];

/**
 * Emitted on every tile and read by none of the stylesheet's rules — on
 * purpose. The tile carries no application data, so the system has no use for
 * these; an application that puts its own content on a tile does, and what it
 * needs is values already known-safe on both bands rather than colours it
 * invented on top of a muted base. Dropping them would silently push consumers
 * back into guessing, which is the one way to lose the contrast guarantee.
 */
const CONTENT_VARS = [
  '--mc-t-strong',
  '--mc-t-muted',
  '--mc-t-faint',
  '--mc-bar-track',
  '--mc-bar-fill',
];

/** The twelve properties `cardCssVars` is documented to emit. This list is API. */
const EXPECTED_VARS = [...SURFACE_VARS, ...TILE_TEXT_VARS, ...CONTENT_VARS];

describe('cardCssVars', () => {
  test('returns exactly the twelve documented properties, in both bands', () => {
    assert.equal(EXPECTED_VARS.length, 12, 'the expectation list itself drifted');
    for (const card of [INK_CARD, PAPER_CARD]) {
      const vars = cardCssVars(card);
      assert.deepEqual(Object.keys(vars).sort(), [...EXPECTED_VARS].sort(), card.id);
      for (const key of EXPECTED_VARS) {
        assert.equal(typeof vars[key], 'string', `${card.id}: ${key} must be a string`);
        assert.ok(vars[key].length > 0, `${card.id}: ${key} is empty`);
      }
    }
  });

  test('carries the base through untouched and derives the fade from it', () => {
    const vars = cardCssVars(INK_CARD);
    assert.equal(vars['--mc-base'], INK_CARD.base);
    assert.equal(vars['--mc-base-fade'], toTransparent(INK_CARD.base));
  });

  test('selects the band token set', () => {
    const ink = cardCssVars(INK_CARD);
    const paper = cardCssVars(PAPER_CARD);
    assert.equal(ink['--mc-t-title'], INK.title);
    assert.equal(ink['--mc-t-detail'], INK.detail);
    assert.equal(paper['--mc-t-title'], PAPER.title);
    assert.equal(paper['--mc-t-detail'], PAPER.detail);
    assert.notEqual(ink['--mc-t-title'], paper['--mc-t-title'], 'the two bands must differ');
  });

  // The nuance worth pinning: these are emitted whether or not the tile renders
  // them, so a consumer never has to reach back into the JS for a safe value.
  test('emits the content roles the tile itself never draws', () => {
    for (const card of [INK_CARD, PAPER_CARD]) {
      const vars = cardCssVars(card);
      const t = card.band === 'ink' ? INK : PAPER;
      assert.equal(vars['--mc-t-strong'], t.strong, `${card.id}: strong`);
      assert.equal(vars['--mc-t-muted'], t.muted, `${card.id}: muted`);
      assert.equal(vars['--mc-t-faint'], t.faint, `${card.id}: faint`);
      assert.equal(vars['--mc-bar-track'], t.barTrack, `${card.id}: bar track`);
      assert.equal(vars['--mc-bar-fill'], t.barFill, `${card.id}: bar fill`);
    }
  });

  test('passes the motif and its size through from the family library', () => {
    const vars = cardCssVars(PAPER_CARD, { motifStrength: 1.2 });
    assert.equal(vars['--mc-motif'], motifImage('chevron', 'paper', 1.2));
    assert.equal(vars['--mc-motif-size'], motifSize('chevron'));
  });

  test('cardCssText is the same data as a style attribute', () => {
    const vars = cardCssVars(INK_CARD);
    const text = cardCssText(INK_CARD);
    for (const key of EXPECTED_VARS) {
      assert.ok(text.includes(`${key}:${vars[key]}`), `style text is missing ${key}`);
    }
    assert.equal(text.split(';--mc-').length, EXPECTED_VARS.length, 'one declaration per property');
  });
});

describe('toTransparent', () => {
  // Why this helper exists at all: fading to the keyword `transparent` fades to
  // transparent *black*, which drags a grey fringe through the middle of the
  // wash. Every branch below has to end at the same hue, alpha 0.
  test('adds a zero alpha to a function colour that has none', () => {
    assert.equal(toTransparent('oklch(0.3 0.05 250)'), 'oklch(0.3 0.05 250 / 0)');
  });

  test('replaces an existing alpha instead of appending a second one', () => {
    assert.equal(toTransparent('oklch(0.3 0.05 250 / .5)'), 'oklch(0.3 0.05 250 / 0)');
    assert.equal(toTransparent('oklch(0.3 0.05 250 / 50%)'), 'oklch(0.3 0.05 250 / 0)');
    const out = toTransparent('oklch(0.3 0.05 250 / .5)');
    assert.equal(out.split('/').length, 2, 'exactly one alpha component');
  });

  test('handles the legacy rgba comma spelling', () => {
    assert.equal(toTransparent('rgba(255,255,255,.8)'), 'rgba(255,255,255,0)');
    assert.equal(toTransparent('rgb(1 2 3)'), 'rgb(1 2 3 / 0)');
  });

  test('handles hex, short and long', () => {
    assert.equal(toTransparent('#abc'), '#abc0');
    assert.equal(toTransparent('#abcd'), '#abc0');
    assert.equal(toTransparent('#aabbcc'), '#aabbcc00');
    assert.equal(toTransparent('#aabbccdd'), '#aabbcc00');
  });

  test('falls back to the transparent keyword for anything it cannot read', () => {
    for (const junk of ['nonsense', '', 'var(--x)']) {
      assert.equal(toTransparent(junk), 'transparent');
    }
  });
});

describe('cardStyles', () => {
  test('returns the four layers plus the resolved card', () => {
    const s = cardStyles(INK_CARD);
    for (const key of ['root', 'crest', 'wash', 'content']) {
      assert.equal(typeof s[key], 'string', `${key} must be a style string`);
      assert.ok(s[key].length > 0, `${key} is empty`);
    }
    assert.equal(s.band, 'ink');
    assert.equal(s.base, INK_CARD.base);
    assert.equal(s.tokens, INK);
  });

  test('the root clips the decorative layers and paints the base', () => {
    const { root } = cardStyles(PAPER_CARD);
    assert.ok(root.includes('position:relative'));
    assert.ok(root.includes('overflow:hidden'), 'the crest must be clipped to the tile');
    assert.ok(root.includes(`background:${PAPER_CARD.base}`));
  });

  /**
   * The tile is sized by ratio, not by content. With only a name and a digit
   * group on it a content-sized box reads as a generic panel; ID-1 (85.60 x
   * 53.98 mm = 1.586) is what makes it read as a card without any skeuomorphic
   * decoration. A `min-height` alongside it would let a long name stretch one
   * tile out of ratio in a grid, so the geometry deliberately carries no such
   * key any more.
   */
  test('the root is sized by the ID-1 card ratio and nothing else', () => {
    assert.equal(GEOMETRY.aspect, '1.586');
    assert.ok(!('minHeight' in GEOMETRY), 'a fixed height would fight the aspect ratio');
    const { root } = cardStyles(INK_CARD);
    assert.ok(root.includes(`aspect-ratio:${GEOMETRY.aspect}`), `root does not set the ratio: ${root}`);
    assert.ok(!/min-height/.test(root), 'the root must not pin a height');
  });

  // Regression test. `-webkit-mask-composite: source-in` is the prefixed
  // spelling of `mask-composite: intersect`; they are not duplicates of each
  // other. Dropping the prefixed pair breaks Safari, dropping the unprefixed
  // pair breaks everything current — and in both cases the tile still renders,
  // just with the motif spilling across the whole crest box.
  test('the crest carries both the prefixed and the unprefixed mask spellings', () => {
    const { crest } = cardStyles(INK_CARD);
    assert.ok(crest.includes('-webkit-mask-composite:source-in'), 'missing prefixed composite');
    assert.ok(crest.includes('mask-composite:intersect'), 'missing unprefixed composite');
    assert.ok(crest.includes(`-webkit-mask-image:${GEOMETRY.crestMask}`), 'missing prefixed mask');
    assert.ok(crest.includes(`mask-image:${GEOMETRY.crestMask}`), 'missing unprefixed mask');
  });

  test('the crest is pinned to the trailing edge at the geometry width', () => {
    const { crest } = cardStyles(INK_CARD);
    assert.ok(crest.includes('position:absolute'));
    assert.ok(crest.includes('right:0'));
    assert.ok(crest.includes(`width:${GEOMETRY.crestWidth}`));
    assert.ok(crest.includes('pointer-events:none'), 'decorative layers must not take pointer hits');
    assert.ok(crest.includes(`background-image:${motifImage('brush', 'ink', 1.5)}`));
  });

  // Rule 04. The wash is what makes the contrast floors hold at any motif
  // strength, so its endpoints matter: it must run from the base to that same
  // base at alpha 0, never to the `transparent` keyword.
  test('the wash interpolates from the base to the base at alpha zero', () => {
    for (const card of [INK_CARD, PAPER_CARD]) {
      const { wash } = cardStyles(card);
      const fade = toTransparent(card.base);
      assert.ok(
        wash.includes(`linear-gradient(90deg,${card.base} ${GEOMETRY.washStops},${fade} ${GEOMETRY.washEnd})`),
        `${card.id}: unexpected wash ramp — ${wash}`
      );
      assert.ok(!wash.includes('transparent'), `${card.id}: the wash must not fade to keyword black`);
      assert.ok(wash.includes('inset:0'), `${card.id}: the wash covers the whole tile`);
    }
  });

  /**
   * The content box fills the tile and pushes its two lines apart. That is what
   * makes the ratio legible as a card: the name sits on the top edge and the
   * digit group on the bottom, with the empty middle reading as card face
   * rather than as slack in a stack.
   */
  test('content fills the tile, sits above the wash, and splits its two lines', () => {
    const { content } = cardStyles(INK_CARD);
    assert.ok(content.includes('position:relative'), 'content must establish a stacking context');
    assert.ok(content.includes(`padding:${GEOMETRY.padding}`));
    assert.equal(GEOMETRY.padding, '14px 16px');
    assert.ok(content.includes('height:100%'), 'content must fill the ratio-sized box');
    assert.ok(content.includes('justify-content:space-between'), 'the two lines sit at the edges');
    assert.ok(content.includes('flex-direction:column'));
  });
});

describe('option clamping', () => {
  test('scrim is clamped into 0-1 in both consumption paths', () => {
    assert.equal(cardCssVars(INK_CARD, { scrim: 5 })['--mc-scrim'], '1');
    assert.equal(cardCssVars(INK_CARD, { scrim: -2 })['--mc-scrim'], '0');
    assert.equal(cardCssVars(INK_CARD, { scrim: 0.4 })['--mc-scrim'], '0.4');

    assert.ok(cardStyles(INK_CARD, { scrim: 5 }).wash.includes('opacity:1.000'));
    assert.ok(cardStyles(INK_CARD, { scrim: -2 }).wash.includes('opacity:0.000'));
  });

  test('motifStrength is clamped to 1.8 in both consumption paths', () => {
    assert.equal(
      cardCssVars(INK_CARD, { motifStrength: 5 })['--mc-motif'],
      cardCssVars(INK_CARD, { motifStrength: 1.8 })['--mc-motif']
    );
    assert.equal(
      cardStyles(INK_CARD, { motifStrength: 5 }).crest,
      cardStyles(INK_CARD, { motifStrength: 1.8 }).crest
    );
  });

  test('the default options are strength 1.5 and full scrim', () => {
    assert.equal(
      cardCssVars(INK_CARD)['--mc-motif'],
      cardCssVars(INK_CARD, { motifStrength: 1.5 })['--mc-motif']
    );
    assert.equal(cardCssVars(INK_CARD)['--mc-scrim'], '1');
  });
});

describe('degradation', () => {
  // A tile must render even when its card record is wrong: a renamed motif or a
  // typo'd band should cost identity, not the whole tile.
  test('an unknown band renders as paper', () => {
    const vars = cardCssVars({ band: 'charcoal', base: 'oklch(0.949 0.005 250)', motif: 'chevron' });
    assert.equal(vars['--mc-t-title'], PAPER.title);
    assert.equal(vars['--mc-t-strong'], PAPER.strong);
    assert.equal(vars['--mc-motif'], motifImage('chevron', 'paper', 1.5));
  });

  test('an unknown motif renders as plain', () => {
    const vars = cardCssVars({ band: 'ink', base: 'oklch(0.30 0.038 16)', motif: 'no-such-family' });
    assert.equal(vars['--mc-motif'], motifImage('plain', 'ink', 1.5));
    assert.equal(vars['--mc-motif-size'], 'auto');
  });

  test('a missing base falls back to the band default rather than throwing', () => {
    assert.doesNotThrow(() => cardCssVars({ band: 'ink' }));
    const ink = cardCssVars({ band: 'ink' });
    const paper = cardCssVars({ band: 'paper' });
    assert.match(ink['--mc-base'], /^oklch\(/);
    assert.match(paper['--mc-base'], /^oklch\(/);
    assert.notEqual(ink['--mc-base'], paper['--mc-base']);
  });

  test('an empty or missing card object still produces a full variable set', () => {
    for (const input of [{}, undefined, null]) {
      assert.doesNotThrow(() => cardCssVars(input));
      assert.deepEqual(Object.keys(cardCssVars(input)).sort(), [...EXPECTED_VARS].sort());
    }
    assert.doesNotThrow(() => cardStyles(undefined));
  });
});

/**
 * The drift guard. `cardStyles()` and `css/cards.css` are two hand-written
 * expressions of one geometry, and the numbers in them are coupled to each
 * other: the 44% crest, the 48%/36% mask stops and the 50%/74% wash stops were
 * chosen together so that pattern and type provably never overlap. Editing one
 * file and not the other produces two tiles that are subtly different, and no
 * other test in the repo would notice.
 */
describe('GEOMETRY agrees with css/cards.css', () => {
  const css = readFileSync(join(HERE, '..', 'css', 'cards.css'), 'utf8');
  // Strip comments BEFORE squashing. Otherwise prose describing a declaration
  // satisfies a guard looking for the declaration — this file's own comments
  // mention `bottom:0` precisely to explain why it is gone, which is enough to
  // make a naive check pass on a stylesheet that no longer has it.
  const min = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, '');
  const squash = (s) => s.replace(/\s+/g, '');

  test('the crest width matches', () => {
    assert.ok(
      min.includes(`--mc-crest-width:${squash(GEOMETRY.crestWidth)}`),
      `stylesheet does not declare --mc-crest-width: ${GEOMETRY.crestWidth}`
    );
    assert.equal(GEOMETRY.crestWidth, '44%');
  });

  test('the crest mask stops match, in both spellings', () => {
    // The stylesheet parameterises the bottom fade as a custom property where
    // the JS bakes in a literal, so compare against the same shape.
    const mask = squash(crestMaskFor('var(--mc-crest-fade)'));
    assert.ok(min.includes(`-webkit-mask-image:${mask}`), 'prefixed mask stops differ from GEOMETRY');
    assert.ok(min.includes(`mask-image:${mask}`), 'unprefixed mask stops differ from GEOMETRY');
    // The 48%/36% pair is the actual coupling; assert it is really in there and
    // the comparison above is not passing on an empty string.
    assert.ok(mask.includes('48%') && mask.includes('36%'));
  });

  test('the crest mask is composited in both spellings on the stylesheet side too', () => {
    assert.ok(min.includes('-webkit-mask-composite:source-in'), 'stylesheet lost the Safari spelling');
    assert.ok(min.includes('mask-composite:intersect'), 'stylesheet lost the standard spelling');
  });

  test('the wash stops match', () => {
    assert.ok(
      min.includes(`var(--mc-base)${squash(GEOMETRY.washStops)}`),
      `stylesheet wash does not start at ${GEOMETRY.washStops}`
    );
    assert.ok(
      min.includes(`var(--mc-base-fade)${squash(GEOMETRY.washEnd)}`),
      `stylesheet wash does not end at ${GEOMETRY.washEnd}`
    );
    assert.ok(squash(GEOMETRY.washStops).includes('50%') && GEOMETRY.washEnd === '74%');
  });

  /*
   * The fourth member of the coupled set, and the one that turns rule 04 from
   * a hope into a guarantee. The wash is flat to 50% and reaches zero at 74%;
   * the crest mask starts opening at 56%. If the name box is allowed to run
   * past the wash's end, long card names put their tail glyphs over live
   * motif — which is exactly what `max-width: 100%` used to permit. This test
   * fails if anyone widens the cap past the wash, or drops it entirely.
   */
  test('the text column never runs past the wash', () => {
    assert.ok(
      min.includes(`--mc-text-column:${squash(GEOMETRY.textColumn)}`),
      `stylesheet does not declare --mc-text-column: ${GEOMETRY.textColumn}`
    );
    assert.ok(
      min.includes('max-width:var(--mc-text-column)'),
      'the card name is not bounded by --mc-text-column'
    );
    const column = parseFloat(GEOMETRY.textColumn);
    const washEnd = parseFloat(GEOMETRY.washEnd);
    assert.ok(
      column <= washEnd,
      `text column ${GEOMETRY.textColumn} runs past the wash end ${GEOMETRY.washEnd}`
    );
  });

  /*
   * The coupling that makes 0.698 a derived number rather than a taste call.
   *
   * The crest box is `crestWidth` of the tile's width and, on a card-ratio
   * tile, the tile's full height. So its own ratio is necessarily
   *     crestWidth (as a fraction) x tileAspect
   * and pinning it to that value renders identically to the old `bottom:0`
   * while refusing to deform on tiles of any other shape. Change the crest
   * width or the card ratio without re-deriving this and the shipped tile
   * silently starts stretching its own artwork — which is exactly the bug
   * this replaced, so it gets a test.
   */
  test('the crest aspect is the product of the crest width and the card ratio', () => {
    const derived = (parseFloat(GEOMETRY.crestWidth) / 100) * parseFloat(GEOMETRY.aspect);
    assert.ok(
      Math.abs(derived - parseFloat(GEOMETRY.crestAspect)) < 0.002,
      `crestAspect ${GEOMETRY.crestAspect} should be ~${derived.toFixed(4)} ` +
        `(${GEOMETRY.crestWidth} x ${GEOMETRY.aspect})`
    );
    assert.ok(
      min.includes(`--mc-crest-aspect:${squash(GEOMETRY.crestAspect)}`),
      'stylesheet does not declare --mc-crest-aspect'
    );
    assert.ok(
      min.includes('aspect-ratio:var(--mc-crest-aspect)'),
      'the crest ratio is declared but never applied'
    );
    // The whole point: the crest must not be stretched to the tile.
    assert.ok(
      !/\.mc-card__crest\{[^}]*bottom:0/.test(min),
      'the crest is pinned to the tile bottom again — artwork will stretch'
    );
  });

  test('the default crest fade is a no-op, so the shipped tile is unchanged', () => {
    assert.equal(GEOMETRY.crestFade, '100%');
    assert.ok(min.includes('--mc-crest-fade:100%'), 'stylesheet default fade drifted');
    // Both stops land at 100%, i.e. a zero-width transition at the very edge.
    assert.ok(crestMaskFor('100%').includes('#000 100%,transparent'));
  });

  test('the radius, aspect ratio and padding match', () => {
    assert.ok(min.includes(`--mc-radius:${squash(GEOMETRY.radius)}`));
    assert.ok(min.includes(`--mc-aspect:${squash(GEOMETRY.aspect)}`), 'stylesheet is not on the card ratio');
    assert.ok(min.includes('aspect-ratio:var(--mc-aspect)'), 'the ratio is declared but never applied');
    assert.ok(min.includes(`--mc-padding:${squash(GEOMETRY.padding)}`));
  });

  test('the stylesheet reads every variable the shipped tile needs', () => {
    for (const key of [...SURFACE_VARS, ...TILE_TEXT_VARS]) {
      assert.ok(css.includes(`var(${key}`), `stylesheet never reads ${key}`);
    }
  });

  // The other half of that contract, and the more fragile half: the content
  // roles are handed to consumers, not consumed here. A stylesheet rule that
  // started reading one would mean the tile had grown application content back.
  test('the stylesheet reads none of the content roles', () => {
    for (const key of CONTENT_VARS) {
      assert.ok(
        !css.includes(`var(${key}`),
        `${key} is for consumer content — the shipped tile must not render it`
      );
    }
  });

  test('the stylesheet declares a fallback for every variable it reads', () => {
    // So a tile still renders if the JS never ran.
    for (const key of [...SURFACE_VARS, ...TILE_TEXT_VARS]) {
      assert.ok(min.includes(`${key}:`), `stylesheet has no fallback declaration for ${key}`);
    }
  });
});
