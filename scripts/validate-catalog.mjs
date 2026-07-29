/**
 * `npm run validate` — run the technique's rules over the shipped catalogue.
 *
 * The rules in `src/validate.js` are the contract this system makes: two
 * lightness bands, chroma capped at 0.085, motifs from the library only, no two
 * achromatic cards sharing a motif, AA on the label roles and 7:1 on `strong`.
 * The suite already asserts them, but a test run only tells you pass or fail.
 * This prints the actual numbers, because "how much headroom is left on the
 * worst card" is the question you ask when adding card 48.
 *
 * Note which numbers these are. `validateCard` measures every text role a card
 * emits — including `strong`, `muted` and `faint`, which the shipped tile does
 * not render. They are checked anyway because an application that puts its own
 * content on a tile reaches for exactly those, and a value that was never
 * measured is not a guarantee.
 *
 * Usage:
 *   node scripts/validate-catalog.mjs            all 47 cards
 *   node scripts/validate-catalog.mjs uob-ladys  one card by id
 *   node scripts/validate-catalog.mjs --quiet    errors and the summary only
 */

import { CARDS } from '../src/catalog.js';
import { LABEL_ROLES } from '../src/tokens.js';
import { validateCatalog, validateCard, CONTRAST_FLOORS } from '../src/validate.js';

const argv = process.argv.slice(2);
const quiet = argv.includes('--quiet') || argv.includes('-q');
const wantsHelp = argv.includes('--help') || argv.includes('-h');
const targetId = argv.find((a) => !a.startsWith('-'));

if (wantsHelp) {
  console.log('usage: node scripts/validate-catalog.mjs [card-id] [--quiet]');
  process.exit(0);
}

const unknownFlag = argv.find((a) => a.startsWith('-') && !['--quiet', '-q', '--help', '-h'].includes(a));
if (unknownFlag) {
  console.error(`unknown flag ${unknownFlag} — try --help`);
  process.exit(2);
}

const selection = targetId ? CARDS.filter((c) => c.id === targetId) : CARDS;
if (targetId && selection.length === 0) {
  console.error(`no card with id "${targetId}" — ids look like "dbs-vantage" or "uob-prvi-miles-visa"`);
  process.exit(2);
}

/**
 * Lowest ratio among the given roles, and which role produced it.
 *
 * Roles are reported separately rather than as one number because they answer
 * to different floors: the label roles must clear 4.5:1 and `strong` must clear
 * 7:1, so a single "worst" figure would be measured against the wrong bar half
 * the time. `contrast` can be empty when a card failed before it was measured
 * (a bad band, an unparseable base) — that case returns null.
 *
 * @param {Record<string, number>} contrast
 * @param {readonly string[]} roles
 * @returns {{role: string, ratio: number} | null}
 */
function worstOf(contrast, roles) {
  let out = null;
  for (const role of roles) {
    const ratio = contrast[role];
    if (typeof ratio !== 'number' || Number.isNaN(ratio)) continue;
    if (!out || ratio < out.ratio) out = { role, ratio };
  }
  return out;
}

const ALL_ROLES = [...LABEL_ROLES, 'strong'];
const fmt = (w) => (w ? `${w.ratio.toFixed(2)}:1 ${w.role}` : 'n/a');

const measured = selection.map((card) => {
  const { contrast } = validateCard(card);
  return {
    card,
    worstLabel: worstOf(contrast, LABEL_ROLES),
    worstStrong: worstOf(contrast, ['strong']),
    row: {
      id: card.id,
      band: card.band,
      base: card.base,
      motif: card.motif,
      worst: fmt(worstOf(contrast, ALL_ROLES)),
    },
  };
});

const rows = measured.map((m) => m.row);

// Rule 05 is a property of the whole set, so a single-card run cannot check it.
// Run the full catalogue check when that is what was asked for, and be explicit
// about the gap when it was not, rather than implying a clean single-card run
// means the catalogue is clean.
const result = targetId ? validateCard(selection[0]) : validateCatalog(CARDS);

const COLUMNS = [
  ['id', 'id'],
  ['band', 'band'],
  ['base', 'base'],
  ['motif', 'motif'],
  ['worst', 'worst contrast'],
];

if (!quiet) {
  const width = Object.fromEntries(
    COLUMNS.map(([key, head]) => [key, Math.max(head.length, ...rows.map((r) => r[key].length))])
  );
  const line = (cells) => cells.map((c, i) => c.padEnd(width[COLUMNS[i][0]])).join('  ').trimEnd();

  console.log('');
  console.log(line(COLUMNS.map(([, head]) => head)));
  console.log(line(COLUMNS.map(([key]) => '-'.repeat(width[key]))));
  for (const r of rows) console.log(line(COLUMNS.map(([key]) => r[key])));
  console.log('');
  console.log(`floors: label roles ${CONTRAST_FLOORS.label}:1, strong ${CONTRAST_FLOORS.strong}:1`);

  // The two headroom numbers the README quotes. Printing them here is what keeps
  // that claim honest: if a new card lowers either one, the figure changes on
  // the next run instead of quietly going stale in prose.
  const byLabel = measured.filter((m) => m.worstLabel).sort((a, b) => a.worstLabel.ratio - b.worstLabel.ratio)[0];
  const byStrong = measured.filter((m) => m.worstStrong).sort((a, b) => a.worstStrong.ratio - b.worstStrong.ratio)[0];
  if (byLabel) {
    console.log(
      `worst label role: ${byLabel.worstLabel.ratio.toFixed(2)}:1 ` +
        `(${byLabel.card.id}, ${byLabel.worstLabel.role})`
    );
  }
  if (byStrong) {
    console.log(`worst strong role: ${byStrong.worstStrong.ratio.toFixed(2)}:1 (${byStrong.card.id})`);
  }
}

if (result.errors.length) {
  console.log(`\nerrors (${result.errors.length})`);
  for (const e of result.errors) console.log(`  ${e}`);
}

if (!quiet && result.warnings.length) {
  console.log(`\nwarnings (${result.warnings.length})`);
  for (const w of result.warnings) console.log(`  ${w}`);
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const lead = quiet && !result.errors.length ? '' : '\n';
console.log(
  `${lead}${plural(rows.length, 'card')} checked, ` +
    `${plural(result.errors.length, 'error')}, ` +
    `${plural(result.warnings.length, 'warning')}`
);

if (targetId && !quiet) {
  console.log('rule 05 (no two achromatic cards share a motif) is only checked on a full run');
}

// Warnings are deliberately not fatal: the one the catalogue ships with is the
// documented sRGB ceiling on violet near the top of the Paper band, which is a
// design call, not a defect. Errors are.
process.exitCode = result.errors.length ? 1 : 0;
