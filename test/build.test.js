/**
 * `dist/cards.global.js` is a generated file that is committed to the repo,
 * because a single-file page opened over file:// cannot load an ES module. That
 * convenience has one failure mode: someone edits `src/` and does not rebuild,
 * and the browser copy of the library silently lags the one the tests exercise.
 *
 * This file is the staleness guard. It does not re-test the library's
 * behaviour — the other files do that against `src/` — it only asserts that the
 * two copies still describe the same thing.
 *
 * The build is executed in a fresh `node:vm` context rather than imported.
 * `createRequire` would work too (the file assigns to `module.exports`), but it
 * would also assign `globalThis.MutedCardSystem` in the test process, which
 * leaks between test files. A vm context gets the assignment in isolation and
 * throws away the global afterwards.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

import * as src from '../src/index.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST_PATH = join(HERE, '..', 'dist', 'cards.global.js');
const source = readFileSync(DIST_PATH, 'utf8');

/** Evaluate the built file in isolation and hand back what it exposed. */
function loadGlobalBuild() {
  const context = vm.createContext({});
  new vm.Script(source, { filename: 'dist/cards.global.js' }).runInContext(context);
  return context.MutedCardSystem;
}

const built = loadGlobalBuild();

/**
 * Objects made inside a vm context have that context's `Object.prototype`, and
 * `assert.deepEqual` in strict mode compares prototypes — so comparing a built
 * object against a source object directly fails on the realm rather than on the
 * data. Round-tripping through JSON drops the foreign prototype and leaves the
 * structure, which is the only part being asserted.
 */
const plain = (value) => JSON.parse(JSON.stringify(value));

describe('the generated file', () => {
  test('carries its do-not-edit banner', () => {
    assert.ok(
      source.includes('GENERATED FILE — do not edit'),
      'the banner is the only thing telling a reader not to patch dist/ directly'
    );
    assert.ok(source.includes('npm run build'), 'the banner must say how to regenerate');
    assert.ok(source.includes('Source of truth is src/*.js'));
  });

  test('exposes a namespace object on the global', () => {
    assert.equal(typeof built, 'object');
    assert.ok(built !== null);
  });

  test('assigns to module.exports as well, for a CommonJS require()', () => {
    // The other half of the dual assignment. Tested through a stub `module`
    // rather than by asserting on the source text, so a broken guard fails.
    const context = vm.createContext({ module: { exports: {} } });
    new vm.Script(source, { filename: 'dist-cjs' }).runInContext(context);
    assert.equal(context.module.exports, context.MutedCardSystem);
    assert.ok(Array.isArray(context.module.exports.CARDS));
  });
});

describe('the build is in sync with src/', () => {
  // The real guard: every name the ESM entry point advertises has to exist in
  // the global build, or a consumer following the README's <script> path hits
  // an undefined that the ESM path does not have.
  test('every export of src/index.js is present in the global namespace', () => {
    const missing = Object.keys(src).filter((name) => !(name in built));
    assert.deepEqual(missing, [], `dist/ is stale — rebuild with \`npm run build\``);
  });

  test('the global namespace advertises nothing src/index.js does not', () => {
    const extra = Object.keys(built).filter((name) => !(name in src));
    assert.deepEqual(extra, [], 'the global build exposes names the ESM entry point does not');
  });

  test('exported kinds match: a function in src is a function in dist', () => {
    for (const name of Object.keys(src)) {
      assert.equal(
        typeof built[name],
        typeof src[name],
        `${name} is a ${typeof src[name]} in src but a ${typeof built[name]} in dist`
      );
    }
  });

  test('the version string matches', () => {
    assert.equal(built.VERSION, src.VERSION);
  });

  test('the constants and token sets match', () => {
    assert.equal(built.MAX_CHROMA, src.MAX_CHROMA);
    assert.equal(built.ACHROMATIC_CHROMA, src.ACHROMATIC_CHROMA);
    assert.deepEqual(plain(built.CONTRAST_FLOORS), src.CONTRAST_FLOORS);
    assert.deepEqual(plain(built.BAND_RANGES), src.BAND_RANGES);
    assert.deepEqual(plain(built.GEOMETRY), src.GEOMETRY);
    assert.deepEqual(plain(built.INK), src.INK);
    assert.deepEqual(plain(built.PAPER), src.PAPER);
    // The role lists are the newest addition to the token module, which makes
    // them the likeliest thing to exist in src/ and be missing from a dist/
    // that was built before them.
    assert.deepEqual(plain(built.ROLES), src.ROLES);
    assert.deepEqual(plain(built.LABEL_ROLES), src.LABEL_ROLES);
    assert.deepEqual(plain(built.BANDS), src.BANDS);
    assert.deepEqual(plain(built.GROUP_ORDER), src.GROUP_ORDER);
    assert.deepEqual(plain(built.TWIN_GROUPS), src.TWIN_GROUPS);
  });

  // The catalogue is the largest piece of data in the build and the piece most
  // likely to be edited without rebuilding, so it gets its own comparison
  // rather than riding on the deepEqual above.
  test('the built catalogue and the source catalogue are the same list', () => {
    const builtCards = plain(built.CARDS);
    assert.equal(builtCards.length, src.CARDS.length, 'dist/ has a different number of cards');
    assert.deepEqual(
      builtCards.map((c) => c.id),
      src.CARDS.map((c) => c.id),
      'dist/ and src/ disagree on the card list — rebuild with `npm run build`'
    );
    assert.deepEqual(builtCards, plain(src.CARDS), 'a card record differs between dist/ and src/');
  });

  test('the built motif library matches', () => {
    assert.deepEqual(plain(built.MOTIFS), src.MOTIFS);
    assert.deepEqual(plain(built.MOTIF_FAMILIES), src.MOTIF_FAMILIES);
  });
});

describe('the built code behaves like the source', () => {
  // A spot check that the concatenator did not just copy the *names* across —
  // cross-module references (card.js calling into motifs.js and tokens.js) are
  // resolved by lexical scope in the bundle rather than by imports, so they are
  // the part most likely to break silently.
  test('cardCssVars produces identical output in both copies', () => {
    for (const card of src.CARDS) {
      assert.deepEqual(
        plain(built.cardCssVars(card, { motifStrength: 1.5 })),
        src.cardCssVars(card, { motifStrength: 1.5 }),
        `${card.id}: dist/ and src/ render different custom properties`
      );
    }
  });

  test('validateCatalog agrees in both copies', () => {
    assert.deepEqual(plain(built.validateCatalog(built.CARDS)), src.validateCatalog(src.CARDS));
  });

  test('resolveCard agrees in both copies', () => {
    for (const q of ['uob-pref', 'hsbc-revo', "UOB Lady's Solitaire", 'zzzz']) {
      const a = built.resolveCard(q);
      const b = src.resolveCard(q);
      assert.deepEqual(a && a.id, b && b.id, `resolveCard(${JSON.stringify(q)}) disagrees`);
    }
  });
});
