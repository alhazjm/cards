/**
 * Just enough colour science to check the system's own claims.
 *
 * The reference sheet asserts "AA 4.5:1 on every label, >=7:1 on the amount,
 * for all 47 cards, at any motif strength". That is a testable statement, and
 * this module is what makes it a test instead of a promise: OKLCH in, sRGB
 * out, alpha-composite the text over the base, compute WCAG 2.x contrast.
 *
 * Zero dependencies, because the whole library has zero dependencies.
 *
 * Conversion is Björn Ottosson's OKLab matrices. Values outside sRGB are
 * clipped per channel and flagged — the sheet's own note about violet and blue
 * running out of gamut near the top of the Paper band is exactly this, and a
 * clipped colour is what a screen will actually show, so clipping before
 * measuring contrast is the honest thing to do.
 */

const OKLCH_RE = /^\s*oklch\(\s*([^\s/]+)\s+([^\s/]+)\s+([^\s/]+)\s*(?:\/\s*([^\s)]+)\s*)?\)\s*$/i;
const RGB_RE = /^\s*rgba?\(([^)]+)\)\s*$/i;
const HEX_RE = /^#([0-9a-f]{3,8})$/i;

/** Parse `50%` / `.5` / `1` into a 0-1 number. */
function num(v, scale = 1) {
  const s = String(v).trim();
  if (s.endsWith('%')) return (parseFloat(s) / 100) * scale;
  return parseFloat(s);
}

/**
 * @param {string} str An `oklch(L C H)` or `oklch(L C H / A)` string.
 * @returns {{l: number, c: number, h: number, alpha: number}|null}
 */
export function parseOklch(str) {
  const m = OKLCH_RE.exec(String(str));
  if (!m) return null;
  return {
    l: num(m[1]),
    c: num(m[2]),
    h: parseFloat(m[3]) || 0,
    alpha: m[4] === undefined ? 1 : num(m[4]),
  };
}

function gamma(x) {
  return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
}

function degamma(x) {
  return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
}

/**
 * OKLCH -> 8-bit sRGB.
 *
 * @param {{l: number, c: number, h: number}} oklch
 * @returns {{r: number, g: number, b: number, clipped: boolean}} Channels are
 *   0-255 floats. `clipped` is true when the colour was outside sRGB and had
 *   to be pulled back in — i.e. the screen cannot show the requested colour.
 */
export function oklchToSrgb({ l, c, h }) {
  const hr = (h * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const L = l_ * l_ * l_;
  const M = m_ * m_ * m_;
  const S = s_ * s_ * s_;

  const lin = [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];

  let clipped = false;
  const out = lin.map((v) => {
    const enc = gamma(v);
    if (enc < -0.0001 || enc > 1.0001) clipped = true;
    return Math.min(255, Math.max(0, enc * 255));
  });

  return { r: out[0], g: out[1], b: out[2], clipped };
}

/**
 * Parse any colour this library emits into 8-bit RGBA.
 *
 * Handles `oklch()`, `rgb()`/`rgba()` in both the comma and space spellings,
 * and 3/4/6/8-digit hex. Anything else returns null rather than guessing.
 *
 * @param {string} str
 * @returns {{r: number, g: number, b: number, a: number, clipped?: boolean}|null}
 */
export function parseColor(str) {
  const s = String(str).trim();

  const ok = parseOklch(s);
  if (ok) {
    const rgb = oklchToSrgb(ok);
    return { r: rgb.r, g: rgb.g, b: rgb.b, a: ok.alpha, clipped: rgb.clipped };
  }

  const rgbm = RGB_RE.exec(s);
  if (rgbm) {
    const parts = rgbm[1].includes(',') ? rgbm[1].split(',') : rgbm[1].split('/').join(' ').split(/\s+/);
    const vals = parts.map((p) => p.trim()).filter(Boolean);
    return {
      r: num(vals[0], 255),
      g: num(vals[1], 255),
      b: num(vals[2], 255),
      a: vals[3] === undefined ? 1 : num(vals[3]),
    };
  }

  const hexm = HEX_RE.exec(s);
  if (hexm) {
    let hx = hexm[1];
    if (hx.length === 3 || hx.length === 4) hx = hx.split('').map((ch) => ch + ch).join('');
    const int = (i) => parseInt(hx.slice(i, i + 2), 16);
    return { r: int(0), g: int(2), b: int(4), a: hx.length === 8 ? int(6) / 255 : 1 };
  }

  if (s.toLowerCase() === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (s.toLowerCase() === 'white') return { r: 255, g: 255, b: 255, a: 1 };
  if (s.toLowerCase() === 'black') return { r: 0, g: 0, b: 0, a: 1 };

  return null;
}

/**
 * Alpha-composite `fg` over an opaque `bg`, the way a browser does it — in
 * encoded sRGB, not in linear light.
 *
 * @param {{r: number, g: number, b: number, a: number}} fg
 * @param {{r: number, g: number, b: number}} bg
 * @returns {{r: number, g: number, b: number}}
 */
export function composite(fg, bg) {
  const a = fg.a === undefined ? 1 : fg.a;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
  };
}

/**
 * WCAG 2.x relative luminance.
 * @param {{r: number, g: number, b: number}} rgb 0-255 channels.
 * @returns {number} 0-1.
 */
export function relativeLuminance({ r, g, b }) {
  const R = degamma(r / 255);
  const G = degamma(g / 255);
  const B = degamma(b / 255);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

/**
 * WCAG 2.x contrast ratio between two colours. Any alpha on either colour is
 * resolved against `over` (default white) first, so passing a translucent text
 * token and an opaque base does the right thing.
 *
 * @param {string|object} fg
 * @param {string|object} bg
 * @returns {number} 1-21.
 */
export function contrastRatio(fg, bg) {
  const f = typeof fg === 'string' ? parseColor(fg) : fg;
  const b = typeof bg === 'string' ? parseColor(bg) : bg;
  if (!f || !b) return NaN;

  const bgOpaque = b.a === undefined || b.a === 1 ? b : composite(b, { r: 255, g: 255, b: 255 });
  const fgOpaque = composite(f, bgOpaque);

  const l1 = relativeLuminance(fgOpaque);
  const l2 = relativeLuminance(bgOpaque);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}
