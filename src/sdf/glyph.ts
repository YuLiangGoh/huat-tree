/** Rasterises text with a canvas and turns it into a signed distance grid (main thread only). */
import { allFonts, lacks } from '../fonts';
import { glyphKey, type GlyphField, type GlyphMap, type Part, type Recipe } from './types';

const cache = new Map<string, Promise<GlyphField>>();
export const FONT = {
  brush: (px: number) => `400 ${px}px "Huat Brush", "Ma Shan Zheng", "Huat Serif", "Noto Serif SC", "Songti SC", "Noto Serif CJK SC", serif`,
  serif: (px: number) => `900 ${px}px "Huat Serif", "Noto Serif SC", "Songti SC", "Noto Serif CJK SC", serif`,
};

export async function loadGlyphs(text: string, font: NonNullable<Part['font']> = 'brush'): Promise<void> {
  if (!text.trim()) return;
  const wants = font === 'brush' ? ['400 64px "Huat Brush"'] : [];
  if (font === 'serif' || lacks(text, 'brush')) wants.push('900 64px "Huat Serif"');
  // The brush font has no 發 or 樹 at all. The serif stands in for those.
  if (lacks(font === 'brush' ? text.replace(/[發樹]/g, '') : text, font)) { await allFonts(); wants.push('400 64px "Ma Shan Zheng"', '900 64px "Noto Serif SC"'); }
  await Promise.all(wants.map((f) => document.fonts.load(f, text).catch(() => [])));
}

const INF = 1e12;
/** Felzenszwalb & Huttenlocher's exact 1D distance transform. */
function edt1d(f: Float64Array, d: Float64Array, v: Int32Array, z: Float64Array, n: number) {
  let k = 0;
  v[0] = 0; z[0] = -INF; z[1] = INF;
  for (let q = 1; q < n; q++) {
    let s: number;
    do {
      const r = v[k];
      s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q; z[k] = s; z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = f[v[k]] + (q - v[k]) ** 2;
  }
}
function edt(grid: Float64Array, w: number, h: number) {
  const m = Math.max(w, h), f = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
    edt1d(f, d, v, z, h);
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = grid[y * w + x];
    edt1d(f, d, v, z, w);
    for (let x = 0; x < w; x++) grid[y * w + x] = d[x];
  }
}

function rasterise(text: string, font: NonNullable<Part['font']>): GlyphField {
  const H = 144, em = 112;
  const cv = document.createElement('canvas');
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.font = FONT[font](em);
  const box = g.measureText(text);
  const inkW = box.actualBoundingBoxLeft + box.actualBoundingBoxRight;
  const inkH = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
  const n = [...text].length;
  // Fit the ink, not the em box, so every glyph sits dead centre.
  const px = em * Math.min((H - 16) / inkH, ((H - 16) * Math.max(n, 1) * 1.1) / inkW);
  const W = Math.ceil((inkW * px) / em + 16);
  cv.width = W; cv.height = H;
  g.font = FONT[font](px);
  g.fillStyle = '#fff';
  const b = g.measureText(text);
  g.fillText(text, (W - (b.actualBoundingBoxRight - b.actualBoundingBoxLeft)) / 2, (H + b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
  const px4 = g.getImageData(0, 0, W, H).data;
  const outer = new Float64Array(W * H), inner = new Float64Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const a = px4[i * 4 + 3] / 255;
    outer[i] = a >= 1 ? 0 : a <= 0 ? INF : Math.max(0, 0.5 - a) ** 2;
    inner[i] = a <= 0 ? 0 : a >= 1 ? INF : Math.max(0, a - 0.5) ** 2;
  }
  edt(outer, W, H); edt(inner, W, H);
  const data = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) data[i] = (Math.sqrt(outer[i]) - Math.sqrt(inner[i])) / H;
  return { w: W, h: H, aspect: W / H, data };
}

export async function glyphsFor(recipe: Pick<Recipe, 'parts'>): Promise<GlyphMap> {
  const out: GlyphMap = {};
  const flat = (ps: Part[]): Part[] => ps.flatMap((p) => (p.shape === 'group' ? flat(p.parts ?? []) : [p]));
  await Promise.all(flat(recipe.parts).filter((p) => p.shape === 'text' && p.text?.trim()).map(async (p) => {
    const font = p.font ?? 'brush', key = glyphKey(p.text!, font);
    if (!cache.has(key)) cache.set(key, loadGlyphs(p.text!, font).then(() => rasterise(p.text!, font)));
    out[key] = await cache.get(key)!;
  }));
  return out;
}
