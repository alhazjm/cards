# Trademarks and attribution

## No affiliation

This is an independent, unofficial open-source project about a CSS technique. It is not
affiliated with, endorsed by, sponsored by, or approved by any bank, card issuer, payment
network, or co-brand partner named anywhere in this repository.

## Names are used to identify, not to claim

The repository ships a catalogue of 47 tiles as evidence that the technique scales past a
handful of hand-tuned examples. Evidence only works if you can tell what each tile stands for,
which is why the entries carry real product names.

Issuer names — including DBS, Citi, UOB, HSBC, OCBC, Trust, Maybank and SAFRA — network names —
including Visa, Mastercard and American Express — and the individual product names (Altitude,
PRVI Miles, Revolution, 90°N, yuu, KrisFlyer, and the rest) are the trademarks or registered
trademarks of their respective owners.

They appear here nominatively: solely to identify which product a given tile represents. No
claim of ownership, no assertion of any right in those marks, and no suggestion of a commercial
relationship is made or intended.

## What this repository does not contain

- No issuer logos or wordmarks, in any format.
- No card artwork, photographs, scans, or renders.
- No traced, redrawn, or auto-vectorised version of any of the above.
- No motif derived from a specific piece of card art.

Every motif in `src/motifs.js` is original CSS geometry, hand-written as gradients (plus one
inline SVG polyline), and named for what it draws — concentric arcs, low-poly planes,
topographic rings, dot lattice, and so on. The `usedBy` field in `MOTIF_FAMILIES` records which
tiles a family is assigned to; it does not mean the family reproduces, imitates, or was traced
from that card's design. A motif is a disambiguation cue chosen by this project, not a likeness.

Please do not describe a motif as "the &lt;issuer&gt; pattern" in code, docs, commits, or issues.
That framing is inaccurate about how the motifs were made, and it is the one thing most likely
to give a reader the wrong impression about this project.

## About the colours

Each card's base colour is a muted derivation of a general hue impression, not a reproduction of
any issuer's brand colour specification. Rule 01 snaps lightness into one of two narrow bands and
rule 02 clamps chroma to 0.085, so the published value is by construction a long way from any
colour it started near — that discarding is the entire point of the technique.

These values are chosen to keep 47 tiles legible and distinguishable next to each other. They are
not brand colours, are not accurate to any brand guideline, and must not be used as brand colours.

## About the digits on a tile

A tile renders exactly two pieces of text: the card name and a four-digit group. Those four
digits are fictional. They are generated at render time by hashing the card's own id (FNV-1a,
modulo 10000, zero-padded) and exist only so the tile has a second line of type to prove the
contrast tokens against.

No real card number, or any part of one, appears anywhere in this repository. There is nowhere
to put one: a catalogue entry is an id, a display name, a group, a band, an `oklch()` base and a
motif id, and nothing else. The tile has no field for an account, a balance, a date, or a
statement — see CONTRIBUTING.md, which declines PRs that add one.

## Licensing

The MIT licence in `LICENSE` covers the code and data in this repository. It grants copyright
permissions only. It does not grant, and cannot grant, any right in a third party's trademarks,
trade dress, or brand assets. If you redistribute or build on this work, that stays true for you
too, and the responsibility for how you use these names in your own product is yours.

## Contact

If you own rights in a name or a product represented here and you would like a card name changed,
a tile altered, or an entry removed, please open an issue at
<https://github.com/alhazjm/cards/issues> and say what you would like changed. Requests from
rights holders will be acted on promptly; there is no need to escalate first.
