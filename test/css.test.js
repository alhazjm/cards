/**
 * The tile carries two pieces of text and nothing else: the card name, and a
 * last-four digit group. That is a design decision, not an unfinished state.
 *
 * Earlier drafts of this stylesheet also drew an amount, a date range, a
 * progress meter and a note line, and the result was a finance widget wearing a
 * card's proportions. Removing them is what makes the library a CSS technique
 * rather than a component with opinions about someone else's data: everything
 * an application wants on a tile is that application's content, and what the
 * system owes it is a set of text colours already known-safe on both bands.
 *
 * Re-adding those rules is an easy and plausible mistake — it looks like
 * restoring a feature. It should fail loudly here instead.
 *
 * `test/card.test.js` covers the other half of the coupling: that the numbers
 * in this file still match `GEOMETRY`, and that the five consumer-content
 * custom properties are emitted by the JS and read by none of these rules.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const CSS_PATH = join(HERE, '..', 'css', 'cards.css');
const css = readFileSync(CSS_PATH, 'utf8');

/** Strip comments so the markup contract in the header block is not mistaken
 *  for a rule — the contract names `.mc-card__body`, and a naive substring
 *  search would find removed classes there too if any were ever documented. */
const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');

const FORCED_COLORS = '@media (forced-colors: active)';

/**
 * The ordinary rules, with the forced-colors block cut off.
 *
 * That block re-lists `.mc-card__name` and `.mc-card__last4` to hand them to
 * the system palette, so a check that only asked "does this class appear
 * anywhere" would still pass after someone deleted the real rule. Everything
 * about what the tile normally draws is asserted against this slice.
 */
const normal = rules.slice(0, rules.indexOf(FORCED_COLORS));

/**
 * Every class selector named anywhere in the stylesheet — the whole file, not
 * the slice above. "Which classes exist" has to be asked of everything, or a
 * rule appended below the forced-colors block would be invisible to the checks
 * that say a class must not come back.
 */
const selectors = new Set(rules.match(/\.mc-card(?:__|--)?[a-z0-9-]*/g) || []);

/** The declarations of one rule, by selector. Null when there is no such rule. */
function declarations(selector) {
  const at = normal.indexOf(`${selector} {`);
  if (at < 0) return null;
  return normal.slice(at, normal.indexOf('}', at));
}

/** The four layers of the markup contract, in source order. */
const LAYERS = ['.mc-card', '.mc-card__crest', '.mc-card__wash', '.mc-card__body'];

/**
 * The two text elements the tile renders, and the token each is bound to.
 * The binding is the load-bearing part: it is the only join between the token
 * system that `test/contrast.test.js` measures and the pixels a user reads.
 */
const TEXT = {
  '.mc-card__name': '--mc-t-title',
  '.mc-card__last4': '--mc-t-detail',
};

/**
 * Application data that used to live on the tile. Each of these was a real
 * rule in an earlier draft; each was removed on purpose.
 */
const REMOVED = [
  '.mc-card__amount',
  '.mc-card__meta',
  '.mc-card__progress',
  '.mc-card__bar',
  '.mc-card__note',
];

describe('the tile renders exactly two pieces of text', () => {
  test('both text elements have a rule, bound to their band token', () => {
    for (const [sel, token] of Object.entries(TEXT)) {
      const body = declarations(sel);
      assert.ok(body, `${sel} has no rule — the tile cannot render it`);
      assert.ok(
        body.includes(`color: var(${token})`),
        `${sel} must take its colour from ${token}, or the contrast guarantee stops reaching it`
      );
    }
  });

  test('no rule styles application data', () => {
    for (const sel of REMOVED) {
      assert.ok(
        !selectors.has(sel),
        `${sel} is back in css/cards.css — the tile carries no amounts, dates, meters or notes`
      );
    }
  });

  // The set-level version of the same claim. A rule named something new
  // (`.mc-card__balance`, `.mc-card__badge`) would slip past the list above.
  test('the stylesheet defines no classes beyond the documented contract', () => {
    const allowed = new Set([...LAYERS, ...Object.keys(TEXT), '.mc-card--action']);
    const unexpected = [...selectors].filter((s) => !allowed.has(s));
    assert.deepEqual(
      unexpected,
      [],
      'css/cards.css grew a class the markup contract does not document'
    );
  });
});

describe('the markup contract', () => {
  test('every layer of the contract has a rule', () => {
    for (const sel of LAYERS) {
      assert.ok(declarations(sel), `${sel} is in the documented markup but has no rule`);
    }
  });

  // The two decorative layers are painted under the body, so they have to come
  // first in the markup; the header comment is where a consumer reads that, and
  // it is the only place it is stated.
  test('the header documents the aria-hidden decorative layers', () => {
    const header = css.slice(0, css.indexOf('.mc-card {'));
    assert.ok(header.includes('aria-hidden'), 'the contract must say the layers are hidden');
    assert.ok(
      header.includes('mc-card__crest') && header.includes('mc-card__wash'),
      'the contract must show both decorative layers'
    );
    assert.ok(header.includes('mc-card__name') && header.includes('mc-card__last4'));
  });

  test('the decorative layers take no pointer hits', () => {
    for (const sel of ['.mc-card__crest', '.mc-card__wash']) {
      assert.ok(
        declarations(sel).includes('pointer-events: none'),
        `${sel} must not swallow clicks`
      );
    }
  });

  /**
   * Forced-colors mode replaces the palette wholesale, at which point hue and
   * motif carry nothing at all and the decorative layers are pure noise. The
   * tile has to survive that, so the fallback is part of the contract rather
   * than a nicety.
   */
  test('forced-colors mode drops the decoration and hands the text to the system palette', () => {
    const start = rules.indexOf(FORCED_COLORS);
    assert.ok(start > 0, 'the stylesheet has no forced-colors fallback');
    const block = rules.slice(start);
    assert.ok(block.includes('display: none'), 'the decorative layers must be dropped');
    assert.ok(block.includes('.mc-card__crest') && block.includes('.mc-card__wash'));
    assert.ok(block.includes('CanvasText'), 'text must fall back to the system colour');
    for (const sel of Object.keys(TEXT)) {
      assert.ok(block.includes(sel), `${sel} is not covered by the fallback`);
    }
  });
});
