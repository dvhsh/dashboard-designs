/**
 * @file contrast.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Colour maths for chart tokens: OKLCH to sRGB, WCAG contrast ratio, OKLab distance.
 * @whererun [SHARED]
 */

/** An sRGB colour, each channel 0 to 1, gamma encoded. */
export type Rgb = [number, number, number];

/** An OKLCH colour: lightness 0 to 1, chroma, hue in degrees. */
export type Oklch = [number, number, number];

const toLab = ([l, c, h]: Oklch): Rgb => {
  const rad = (h * Math.PI) / 180;
  return [l, c * Math.cos(rad), c * Math.sin(rad)];
};

const encode = (v: number) => {
  const x = Math.min(1, Math.max(0, v));
  return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
};

const decode = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/**
 * Converts OKLCH to gamma-encoded sRGB, clamping out-of-gamut channels.
 * @param color The OKLCH colour.
 */
export const oklchToSrgb = (color: Oklch): Rgb => {
  const [L, a, b] = toLab(color);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    encode(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    encode(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    encode(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
};

/**
 * WCAG relative luminance of an sRGB colour.
 * @param rgb Gamma-encoded sRGB.
 */
export const relativeLuminance = ([r, g, b]: Rgb): number =>
  0.2126 * decode(r) + 0.7152 * decode(g) + 0.0722 * decode(b);

/**
 * WCAG contrast ratio between two colours, 1 to 21.
 * @param a One colour.
 * @param b The other.
 */
export const contrastRatio = (a: Rgb, b: Rgb): number => {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
};

/**
 * Reads `oklch(L C H)` (L as 0–1 or a percentage). Throws on anything else.
 * @param text The CSS colour.
 */
export const parseOklch = (text: string): Oklch => {
  const m = /oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*\)/.exec(text);
  if (!m) throw new Error(`not an oklch() colour: ${text}`);
  const l = Number(m[1]) / (m[2] ? 100 : 1);
  return [l, Number(m[3]), Number(m[4])];
};

/**
 * How far apart two colours look: Euclidean distance in OKLab, times 100.
 * @param a One colour.
 * @param b The other.
 */
export const deltaE = (a: Oklch, b: Oklch): number => {
  const [x, y] = [toLab(a), toLab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) * 100;
};
