/**
 * Regenerate `docs/motif-library.png` from `scripts/motif-sheet.html`.
 *
 * The README shows the motif library, because a pattern library whose README
 * shows no patterns is a worse document — and GitHub cannot render CSS in
 * markdown, so it has to be a raster. A hand-pasted screenshot would be the
 * one artifact in this repo that nothing can check, and it would start lying
 * the first time a family changed. So it is generated, with a command, the
 * same way dist/ is.
 *
 * Uses whatever Chrome or Edge is already installed — headless screenshotting
 * is a stable CLI flag in both, and adding Puppeteer to a zero-dependency repo
 * to take one picture is not a trade worth making. That does mean this script
 * is a local maintenance tool, not part of CI: it is skipped rather than
 * failed when no browser is found.
 *
 * Usage:  npm run shot
 */

import { existsSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = join(root, 'scripts', 'motif-sheet.html');
const out = join(root, 'docs', 'motif-library.png');

/** Ordered by preference; the first one present wins. */
const CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

const browser = CANDIDATES.find((p) => existsSync(p));
if (!browser) {
  console.error('shot: no Chrome or Edge found — skipping.');
  console.error('shot: the committed docs/motif-library.png is unchanged.');
  process.exitCode = 0;
  process.exit();
}

mkdirSync(join(root, 'docs'), { recursive: true });

const WIDTH = 1180; // must match the page's fixed body width, or it letterboxes
const url = `file://${page.replace(/\\/g, '/')}`;

const common = [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars', // a scrollbar gutter would shift the grid
];

function run(extra) {
  return execFileSync(browser, [...common, ...extra, url], {
    stdio: 'pipe',
    timeout: 60_000,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
}

// Pass 1 — ask the page how tall it actually is. Cheaper and far more robust
// than hard-coding a height that needs re-tuning whenever a family is added or
// a caption wraps to a second line.
let height;
try {
  const dom = run([`--window-size=${WIDTH},800`, '--dump-dom']);
  const m = /data-height="(\d+)"/.exec(dom);
  if (!m) throw new Error('page did not report its height (did it fail to load the library?)');
  height = Number(m[1]);
  const families = /data-ready="(\d+)"/.exec(dom);
  console.log(`shot: page reports ${families ? families[1] : '?'} families, ${height}px tall`);
} catch (err) {
  console.error(`shot: measuring pass failed — ${err.message}`);
  process.exitCode = 1;
  process.exit();
}

// Pass 2 — the real capture, at 2x so the fine-pitch families (guilloche at
// 8px, dotline at 6px) survive being viewed on a retina display. That detail is
// the whole reason this image exists.
try {
  run([
    '--force-device-scale-factor=2',
    '--default-background-color=00000000',
    `--window-size=${WIDTH},${height}`,
    `--screenshot=${out}`,
  ]);
} catch (err) {
  console.error(`shot: ${browser} failed — ${err.message}`);
  process.exitCode = 1;
  process.exit();
}

if (!existsSync(out)) {
  console.error('shot: the browser exited cleanly but wrote no file.');
  process.exitCode = 1;
  process.exit();
}

const kb = Math.round(statSync(out).size / 1024);
console.log(`shot: wrote docs/motif-library.png (${kb} KB, 2x)`);
console.log('shot: commit it alongside any change to the motif library.');
