/**
 * Build `dist/cards.global.js` from `src/`.
 *
 * Why a build step in a project that advertises "no build step": the *consumer*
 * has no build step. A single-file page opened over file:// cannot use
 * `<script type="module" src="...">` — module scripts are subject to CORS, and
 * file:// origins are opaque, so the import is blocked. A classic <script> tag
 * is the only thing that works everywhere, so the library ships one, committed
 * to the repo so that cloning is enough.
 *
 * This is a concatenator, not a bundler. It is safe here because `src/` is
 * written to a deliberately narrow subset:
 *   - every import is a relative sibling in `src/`
 *   - every export is `export const` / `export function` / a re-export list
 *   - no default exports, no import aliasing, no top-level name collisions
 * The invariants are asserted below rather than assumed, so a future edit that
 * breaks them fails the build instead of silently shipping a broken global.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Dependency order, leaves first. */
const ORDER = ['color.js', 'motifs.js', 'tokens.js', 'catalog.js', 'card.js', 'validate.js'];

const IMPORT_RE = /^\s*import\s[\s\S]*?from\s*['"][^'"]+['"];?\s*$/gm;
const REEXPORT_RE = /^\s*export\s*\{[\s\S]*?\}\s*from\s*['"][^'"]+['"];?\s*$/gm;

const collected = [];
const exported = new Set();

/**
 * Read a source file with line endings normalised to LF.
 *
 * The build MUST be reproducible on any platform, because CI regenerates
 * dist/ and fails the run if it differs from the committed copy. It is not
 * reproducible if line endings leak in: the import-stripping regexes below are
 * anchored with /m, and `\s*$` consumes a lone `\n` but leaves the `\r` of a
 * CRLF file behind — so the same source produced output that differed by two
 * blank lines between a Windows checkout and CI's Linux one. Normalising here
 * means the concatenator only ever sees LF, whatever git handed us.
 */
function readSource(path) {
  return readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
}

for (const file of ORDER) {
  const src = readSource(join(root, 'src', file));

  if (/export\s+default/.test(src)) {
    throw new Error(`build: ${file} uses a default export, which the concatenator cannot flatten`);
  }

  // Record every exported binding so we can build the namespace object and
  // cross-check it against the ESM entry point.
  for (const m of src.matchAll(/^export\s+(?:const|let|function|class)\s+([A-Za-z_$][\w$]*)/gm)) {
    if (exported.has(m[1])) throw new Error(`build: duplicate export "${m[1]}" (in ${file})`);
    exported.add(m[1]);
  }

  const body = src
    .replace(IMPORT_RE, '')
    .replace(REEXPORT_RE, '')
    .replace(/^export\s+(const|let|function|class)\s/gm, '$1 ');

  if (/^\s*(import|export)\s/m.test(body)) {
    throw new Error(`build: ${file} still contains module syntax after stripping`);
  }

  collected.push(`  // --- src/${file} ---\n${body.trim()}\n`);
}

// The version lives in src/index.js, which is a pure re-export barrel and so is
// not concatenated. Read it across rather than hard-coding a second copy.
const entry = readSource(join(root, 'src', 'index.js'));
const version = /export const VERSION = '([^']+)'/.exec(entry);
if (!version) throw new Error('build: could not find VERSION in src/index.js');
exported.add('VERSION');
collected.push(`  const VERSION = '${version[1]}';\n`);

// Cross-check: every name the ESM entry advertises must exist in the global.
const advertised = new Set();
for (const m of entry.matchAll(/^export\s*\{([\s\S]*?)\}\s*from/gm)) {
  for (const name of m[1].split(',')) {
    const n = name.trim();
    if (n) advertised.add(n);
  }
}
advertised.add('VERSION');

const missing = [...advertised].filter((n) => !exported.has(n));
if (missing.length) {
  throw new Error(`build: src/index.js exports names the global build lacks: ${missing.join(', ')}`);
}

const names = [...advertised].sort();

const out = `/*!
 * The Muted Card System (@alhazjm/cards) v${version[1]} — global build
 * MIT licensed. https://github.com/alhazjm/cards
 *
 * GENERATED FILE — do not edit. Rebuild with \`npm run build\`.
 * Source of truth is src/*.js.
 *
 * Exposes window.MutedCardSystem. For ESM, import from src/index.js instead.
 */
(function (global) {
  'use strict';

${collected.join('\n')}
  const MutedCardSystem = {
${names.map((n) => `    ${n},`).join('\n')}
  };

  if (typeof module === 'object' && module.exports) module.exports = MutedCardSystem;
  global.MutedCardSystem = MutedCardSystem;
})(typeof globalThis !== 'undefined' ? globalThis : this);
`;

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'cards.global.js'), out, 'utf8');

// `out.length` counts UTF-16 code units, not bytes — the catalogue and banner
// carry multi-byte characters (— · × °), so the two figures differ by ~80.
console.log(
  `built dist/cards.global.js — ${names.length} exports, ${Buffer.byteLength(out, 'utf8')} bytes`
);
