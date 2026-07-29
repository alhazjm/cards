/**
 * The catalogue is data, so most of what can go wrong with it is a typo that
 * still parses: a card in a group that does not exist, a motif family that was
 * renamed, a twin registered on one side only, or — the interesting one — two
 * achromatic cards quietly ending up with the same motif, which is the single
 * failure mode the whole "motif disambiguates the blacks" rule exists to
 * prevent.
 *
 * Rule 05 is checked here a second time, by hand, rather than by calling
 * `validateCatalog`. That duplication is deliberate: a bug in the validator and
 * a bug in the catalogue would otherwise cancel out.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  CARDS,
  GROUP_ORDER,
  TWIN_GROUPS,
  ACHROMATIC_CHROMA,
  resolveCard,
  cardsByGroup,
} from '../src/catalog.js';
import { MOTIFS, BANDS } from '../src/motifs.js';
import { parseOklch } from '../src/color.js';
import { validateCatalog } from '../src/validate.js';

/** Pinned, because "47 cards in six groups" is a claim the README makes. */
const EXPECTED_GROUP_COUNTS = { DBS: 11, Citi: 7, UOB: 14, HSBC: 5, OCBC: 8, Others: 2 };

const byId = new Map(CARDS.map((c) => [c.id, c]));

describe('catalogue shape', () => {
  test('holds exactly 47 cards with unique ids', () => {
    assert.equal(CARDS.length, 47);
    assert.equal(new Set(CARDS.map((c) => c.id)).size, 47, 'a card id is duplicated');
  });

  test('every card carries the four values the system needs', () => {
    for (const c of CARDS) {
      assert.ok(c.id && /^[a-z0-9-]+$/.test(c.id), `${c.id}: id must be a lowercase slug`);
      assert.ok(c.name && c.name.length > 0, `${c.id}: missing display name`);
      assert.ok(c.issuer && c.issuer.length > 0, `${c.id}: missing issuer`);
      assert.ok(BANDS.includes(c.band), `${c.id}: band "${c.band}" is not ink or paper`);
      assert.ok(MOTIFS.includes(c.motif), `${c.id}: motif "${c.motif}" is not a real family`);
      assert.ok(parseOklch(c.base), `${c.id}: base "${c.base}" is not an oklch() colour`);
    }
  });

  test('group counts match the documented split', () => {
    const counts = {};
    for (const c of CARDS) counts[c.group] = (counts[c.group] || 0) + 1;
    assert.deepEqual(counts, EXPECTED_GROUP_COUNTS);
    assert.equal(
      Object.values(EXPECTED_GROUP_COUNTS).reduce((a, b) => a + b, 0),
      CARDS.length,
      'the pinned counts must add up to the catalogue'
    );
  });

  test('every group value is in GROUP_ORDER', () => {
    for (const c of CARDS) {
      assert.ok(GROUP_ORDER.includes(c.group), `${c.id}: group "${c.group}" has no display slot`);
    }
    assert.equal(new Set(GROUP_ORDER).size, GROUP_ORDER.length, 'GROUP_ORDER repeats a label');
  });

  test('cardsByGroup covers all 47 cards exactly once', () => {
    const groups = cardsByGroup();
    assert.deepEqual(groups.map((g) => g.label), GROUP_ORDER, 'display order must be GROUP_ORDER');

    const seen = new Set();
    let total = 0;
    for (const g of groups) {
      for (const c of g.cards) {
        assert.equal(c.group, g.label, `${c.id} was filed under ${g.label}`);
        assert.ok(!seen.has(c.id), `${c.id} appears in more than one group`);
        seen.add(c.id);
        total += 1;
      }
    }
    assert.equal(total, CARDS.length);
    assert.equal(seen.size, CARDS.length);
  });
});

describe('the recipe holds across the catalogue', () => {
  test('validateCatalog reports no errors', () => {
    const result = validateCatalog(CARDS);
    assert.deepEqual(result.errors, [], 'the catalogue violates the recipe');
    assert.equal(result.ok, true);
  });

  // Pinned rather than merely allowed. Violet and blue run out of sRGB near the
  // top of the Paper band, which is why both UOB Lady's cards sit at the band
  // floor; Solitaire is the one that still clips. A *new* out-of-gamut card is
  // a design decision someone should make on purpose, so it fails here first.
  test('the only warning is the known Lady’s Solitaire clipping', () => {
    const { warnings } = validateCatalog(CARDS);
    assert.equal(warnings.length, 1, `unexpected warnings:\n${warnings.join('\n')}`);
    assert.match(warnings[0], /^uob-ladys-solitaire: base is outside sRGB/);
  });
});

/**
 * Rule 05 — "motif disambiguates the blacks" — re-implemented independently of
 * `validate.js`. This version collapses twins through `TWIN_GROUPS` rather than
 * through each card's `twin` field, so it also cross-checks the two against
 * each other.
 */
describe('rule 05 — no two achromatic cards share a motif', () => {
  const twinOf = new Map();
  for (const [group, ids] of Object.entries(TWIN_GROUPS)) {
    for (const id of ids) twinOf.set(id, group);
  }

  const achromatic = CARDS.filter((c) => parseOklch(c.base).c <= ACHROMATIC_CHROMA);

  test('a meaningful share of the catalogue is achromatic', () => {
    // If this ever collapsed to a handful of cards the rule-05 test below would
    // pass trivially, so assert the premise: roughly a third of the portfolio
    // is black/silver, where hue carries almost nothing.
    assert.ok(
      achromatic.length >= CARDS.length / 4,
      `only ${achromatic.length} of ${CARDS.length} cards are achromatic — rule 05 is untested`
    );
  });

  test('no collision within a band once twins are collapsed', () => {
    /** @type {Map<string, Set<string>>} `${band}|${motif}` -> distinct owners */
    const index = new Map();
    for (const c of achromatic) {
      const key = `${c.band}|${c.motif}`;
      const owner = twinOf.get(c.id) || c.id;
      if (!index.has(key)) index.set(key, new Set());
      index.get(key).add(owner);
    }

    for (const [key, owners] of index) {
      const [band, motif] = key.split('|');
      assert.equal(
        owners.size,
        1,
        `rule 05 violated: achromatic ${band} cards share the "${motif}" motif — ${[...owners].join(', ')}`
      );
    }
  });

  test('chromatic cards are free to share a motif', () => {
    // Not a loophole — hue is doing the work there. Asserting it keeps someone
    // from "fixing" the catalogue by giving every card a unique family, which
    // would exhaust the library at 23 cards.
    const chromatic = CARDS.filter((c) => parseOklch(c.base).c > ACHROMATIC_CHROMA);
    const motifs = chromatic.map((c) => c.motif);
    assert.ok(
      new Set(motifs).size < motifs.length,
      'expected at least one motif family shared between chromatic cards'
    );
  });
});

describe('network twins', () => {
  test('every id in TWIN_GROUPS is a real card', () => {
    for (const [group, ids] of Object.entries(TWIN_GROUPS)) {
      assert.ok(ids.length >= 2, `${group}: a twin group needs at least two cards`);
      for (const id of ids) {
        assert.ok(byId.has(id), `${group}: "${id}" is not in the catalogue`);
      }
    }
  });

  test('every card with a twin field is registered in that group', () => {
    for (const c of CARDS) {
      if (!c.twin) continue;
      const group = TWIN_GROUPS[c.twin];
      assert.ok(group, `${c.id}: twin group "${c.twin}" is not declared in TWIN_GROUPS`);
      assert.ok(group.includes(c.id), `${c.id}: not listed in TWIN_GROUPS["${c.twin}"]`);
    }
  });

  test('every card listed in a group carries the matching twin field', () => {
    for (const [group, ids] of Object.entries(TWIN_GROUPS)) {
      for (const id of ids) {
        assert.equal(byId.get(id).twin, group, `${id}: twin field does not point back at ${group}`);
      }
    }
  });

  // One artwork issued across several networks. Muting cannot separate what was
  // never visually separate, so twins share a family and a band on purpose, and
  // the network goes in the label instead.
  test('twins share a motif family and a band', () => {
    for (const [group, ids] of Object.entries(TWIN_GROUPS)) {
      const cards = ids.map((id) => byId.get(id));
      const motifs = new Set(cards.map((c) => c.motif));
      const bands = new Set(cards.map((c) => c.band));
      assert.equal(motifs.size, 1, `${group}: twins disagree on motif (${[...motifs].join(', ')})`);
      assert.equal(bands.size, 1, `${group}: twins disagree on band (${[...bands].join(', ')})`);
    }
  });

  // Since the tiles are near-identical by design, the label is the only thing
  // left that tells two twins apart in a list.
  test('twin display labels stay distinguishable from each other', () => {
    for (const ids of Object.values(TWIN_GROUPS)) {
      const names = ids.map((id) => byId.get(id).name);
      assert.equal(new Set(names).size, names.length, `twin labels collide: ${names.join(' / ')}`);
    }
  });
});

describe('resolveCard', () => {
  test('resolves an exact id', () => {
    assert.equal(resolveCard('dbs-vantage').id, 'dbs-vantage');
    for (const c of CARDS) assert.equal(resolveCard(c.id).id, c.id, `${c.id} does not resolve`);
  });

  /**
   * Name folding strips everything that is not a letter or a digit, which means
   * two products whose names differ only by punctuation collapse to one key.
   * The catalogue has exactly one such pair today — "Citi Cash Back+" and
   * "Citi Cash Back" both fold to `citi cash back` — and the map keeps the last
   * one inserted, so the "+" card cannot be reached by name.
   *
   * Pinned as a known limitation rather than hidden: this list must stay at one
   * entry, so a second collision (a plausible thing to introduce with a new
   * card) fails here instead of quietly mis-rendering someone's tile.
   */
  const KNOWN_FOLD_COLLISIONS = new Set(['citi-cash-back-plus']);

  test('resolves an exact display name', () => {
    for (const c of CARDS) {
      if (KNOWN_FOLD_COLLISIONS.has(c.id)) continue;
      assert.equal(resolveCard(c.name).id, c.id, `${c.name} does not resolve to ${c.id}`);
    }
  });

  test('the punctuation-only name collision is still the only one', () => {
    const missed = CARDS.filter((c) => {
      const r = resolveCard(c.name);
      return !r || r.id !== c.id;
    }).map((c) => c.id);

    assert.deepEqual(
      missed,
      [...KNOWN_FOLD_COLLISIONS],
      'a card name no longer resolves to its own card — fold() is discarding a distinguishing character'
    );
    // Documents where it lands today: the un-plussed sibling, which is a
    // different product. Fixing this means teaching fold() about "+".
    assert.equal(resolveCard('Citi Cash Back+').id, 'citi-cash-back');
  });

  test('folds case, punctuation and apostrophes', () => {
    assert.equal(resolveCard('uob ladys solitaire').id, 'uob-ladys-solitaire');
    assert.equal(resolveCard('UOB LADY’S SOLITAIRE').id, 'uob-ladys-solitaire');
    assert.equal(resolveCard('  dbs   live_fresh  ').id, 'dbs-live-fresh');
  });

  // Longest match wins. "UOB Lady's" is a prefix of "UOB Lady's Solitaire", and
  // resolving the Solitaire to the base card would put the wrong tile in front
  // of a user with a real, different card.
  test('longest match wins over a shorter containing name', () => {
    assert.equal(resolveCard("UOB Lady's Solitaire").id, 'uob-ladys-solitaire');
    assert.equal(resolveCard("my UOB Lady's Solitaire card").id, 'uob-ladys-solitaire');
    assert.equal(resolveCard("UOB Lady's").id, 'uob-ladys');
  });

  // These four are the livery keys an existing consumer app already stores.
  // They are the reason the fuzzy fallback exists at all, so they are pinned.
  test('resolves the consumer app’s existing livery keys', () => {
    assert.equal(resolveCard('uob-pref').id, 'uob-preferred');
    assert.equal(resolveCard('uob-one').id, 'uob-one');
    assert.equal(resolveCard('dbs-vantage').id, 'dbs-vantage');
    assert.equal(resolveCard('hsbc-revo').id, 'hsbc-revolution');
  });

  /**
   * Documents a known ambiguity rather than asserting a design.
   *
   * 'dbs-yuu' is a twin *group* key, not a card id: the yuu artwork ships on
   * Amex and on Visa and the two tiles are deliberately near-identical. A bare
   * 'dbs-yuu' therefore cannot be resolved correctly, only plausibly — it lands
   * on the first twin in catalogue order. A caller that needs the right one has
   * to disambiguate by network. If this ever needs to be an explicit error, the
   * change starts by editing this test.
   */
  test('a bare twin-group key resolves to a member of that group, ambiguously', () => {
    const resolved = resolveCard('dbs-yuu');
    assert.ok(resolved, 'a twin-group key should still resolve to something renderable');
    assert.ok(
      TWIN_GROUPS['dbs-yuu'].includes(resolved.id),
      `expected a member of the dbs-yuu twin group, got ${resolved.id}`
    );
    assert.equal(resolved.id, 'dbs-yuu-amex', 'current behaviour: first twin in catalogue order');
    assert.equal(resolved.twin, 'dbs-yuu');
  });

  test('returns null for empty and unknown input', () => {
    for (const q of ['', null, undefined, 0, '   ', '!!!', 'Chase Sapphire Reserve', 'zzzz']) {
      assert.equal(resolveCard(q), null, `${JSON.stringify(q)} should not resolve to a card`);
    }
  });
});
