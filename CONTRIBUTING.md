# Contributing

Thanks for looking. This project is a CSS technique and a library of pure-CSS motifs. The 47 card
tiles are evidence that the technique scales, not the product — so the useful contributions are
the ones that stretch the method: another motif family, another card that tests a corner of the
colour space, a sharper explanation of why a rule exists.

## Before you start

```
npm test           # node:test, no runner to install
npm run validate   # per-card contrast table + the technique's rules
npm run build      # regenerates dist/cards.global.js
```

`npm run validate` also takes a single card id (`npm run validate -- uob-ladys`) and `--quiet`,
which prints errors and the summary only.

`package.json` declares Node 18 as the floor; CI runs the suite on 20 and 22. There is nothing to
install first — see "No dependencies" below.

## Adding a card

See [docs/ADDING-A-CARD.md](docs/ADDING-A-CARD.md) for the full walkthrough. The short version:
a card is one entry in `CARDS` in `src/catalog.js` with a band, a base colour in `oklch()`, and a
motif family id. `npm run validate` then tells you whether it sits inside the recipe — lightness
band, chroma ceiling, contrast floors, and rule 05 for achromatic cards. If validation is clean,
you are done; there is no artwork step and nothing to re-review by eye.

## Adding a motif family

A family is four edits plus a test, and they must land in the same commit:

1. Add the id to `MOTIFS` in `src/motifs.js`.
2. Add its `case` to the `switch` in `motifImage`. Every colour stop goes through the local `c()`
   helper, so do not emit a colour literal directly. `chevron` is the one standing exception — a
   stroked SVG has no gradient stop to colour, so it carries its alpha on `stroke-opacity` — and it
   still derives that alpha from the same clamped strength multiplier `k`. That shared multiplier,
   not the helper on its own, is why rule 03 holds by construction; a family that reaches for the
   alpha any other way has to make the same argument in the same commit.
3. Add the `MOTIF_FAMILIES` entry (`id`, `label`, `usedBy`, `band`, `swatchBase`). `label` says what
   the geometry draws, in plain words.
4. If the family tiles rather than being drawn once across the crest, add its `background-size` to
   `motifSize`. If it repeats at a pitch in px, check it still reads at another size — see
   `MOTIF_REFERENCE_WIDTH` and the `motifScale` tests.
5. Add a test.
6. Run `npm run build` and `npm run shot`, and commit both outputs.

`npm run shot` regenerates `docs/motif-library.png`, the grid the README opens with. It renders
from `dist/cards.global.js` through a headless Chrome or Edge, so it cannot show something the
library does not produce — but it is a committed file like `dist/`, so a new family is invisible in
the README until you re-run it. Nothing enforces this: unlike the `dist/` check, CI has no browser,
so the image is on the honour system. If you have no Chrome or Edge installed the script says so
and exits cleanly, leaving the committed image alone.

The suite cross-checks those three lists — `MOTIFS`, the `motifImage` switch, and
`MOTIF_FAMILIES` — against each other: `MOTIF_FAMILIES` must cover exactly the same set of ids as
`MOTIFS`, nothing may appear in one list and not the other, and every id must render a non-empty,
usable `background-image` carrying at least one measurable mark in both bands. So a half-finished
family fails CI rather than shipping as a silently blank tile.

## The tile carries no application data

A tile renders exactly two pieces of text: the card name and a four-digit group. That is
deliberate and it is not an unfinished state. At aspect-ratio 1.586 with a name and four digits
on it, the tile reads as a card and nothing else has to argue the point.

PRs that add an amount, a date or a date range, a progress bar, a due-date meter, a status badge
or a note line to the shipped tile will be declined. Those belong to whatever application is
using the tile, and the system already hands that application what it needs: `cardCssVars()`
emits `--mc-t-strong`, `--mc-t-muted`, `--mc-t-faint`, `--mc-bar-track` and `--mc-bar-fill` on
every tile, values that are measured against the contrast floors on both bands and used by none
of the shipped rules. Put your content in the tile's body with those, rather than widening the
tile's contract for everyone.

If a role you need genuinely does not exist, that is a different and welcome PR: propose the
token, and it has to clear the floors in `src/validate.js` on both bands like the rest.

## dist/ is committed, and must be rebuilt

`dist/cards.global.js` is generated but checked in. Consumers drop it in with a plain `<script>`
tag and have no build step — and a page opened over `file://` cannot load ESM at all. Any change
under `src/` therefore needs `npm run build` run and the updated `dist/` committed in the same
commit. CI rebuilds and fails the PR if the committed copy differs.

## No dependencies

The project has zero runtime dependencies and zero dev dependencies, which is why there is no
lockfile and no `npm ci` in CI. That is a feature, not an oversight: a technique you can audit in
an afternoon travels further than one you have to install.

A PR that adds a dependency needs a strong reason in the description, and "this is the usual way
to do it" is not one. Test helpers, a formatter, a bundler, a colour library — all have been
considered and rejected; `src/color.js` exists precisely so that no colour dependency is needed.
The same goes for assets: no image files and no font files, ever. Every mark on a tile is drawn
by CSS, which is the claim the whole repository is making.

## The hard constraint: no issuer artwork, ever

Read [TRADEMARKS.md](TRADEMARKS.md) before contributing anything visual. This repository contains
no issuer logo, wordmark, card photograph, render, or traced vector, and it never will. Every
motif is original CSS geometry named for what it draws, and no motif may be derived from, traced
from, or tuned to match a specific piece of card art.

Concretely, a PR will be declined if it adds an image or font file, adds a motif described as
imitating a real card design, names a motif after an issuer, or restores a base colour toward an
issuer's actual brand colour. The colours here are muted derivations that intentionally discard
saturation and lightness; pulling one back toward the real brand colour breaks rule 02 and the
contrast guarantee at the same time.

## Style

Comments and docs explain why a thing is the way it is, including the trade-off that was accepted.
Plain prose, no marketing voice, no emoji in code or headings. Match the surrounding file.
