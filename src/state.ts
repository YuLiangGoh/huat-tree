import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import { byId, LIBRARY } from './recipes';
import type { Colorway, FinishId } from './scene/materials';
import type { LightTint, Species } from './scene/tree';
import { validateRecipe } from './sdf/validate';
import type { Recipe } from './sdf/types';

export interface Hung {
  id: string;
  recipe: string;
  /** Height up the canopy, 0 to 1, and angle round it in radians. */
  t: number;
  a: number;
  finish: FinishId;
  colorway: Colorway;
  /** Printed height in millimetres. */
  mm: number;
  flatBase: boolean;
  hollow: boolean;
}
export type Density = 'quiet' | 'classic' | 'huat';
export interface Greeting { to: string; from: string; msg: string }
export interface TreeState {
  species: Species;
  heightCm: number;
  density: Density;
  tint: LightTint;
  couplet: [string, string, string];
  night: boolean;
  topper: string | null;
  hung: Hung[];
  custom: Recipe[];
  greeting: Greeting;
}

export const COUPLETS: { lines: [string, string, string]; en: string }[] = [
  { lines: ['骏马奔腾辞旧岁', '金羊起舞贺新春', '三羊开泰'], en: 'Horses gallop off with the old year; golden goats dance in the new' },
  { lines: ['天增岁月人增寿', '春满乾坤福满门', '四季长安'], en: 'Heaven adds years and we add life; spring fills the world and luck fills the house' },
  { lines: ['迎新春事事如意', '接鸿福步步高升', '好事临门'], en: 'Greet the spring and all goes well; catch good luck and rise step by step' },
  { lines: ['年年顺景财源广', '岁岁平安福寿多', '吉星高照'], en: 'Smooth years and wide rivers of wealth; safe years with luck and long life' },
  { lines: ['春雨丝丝润万物', '红梅点点绣千山', '春意盎然'], en: 'Fine spring rain wets ten thousand things; red plum embroiders a thousand hills' },
];

let seq = 0;
export const uid = () => `o${Date.now().toString(36)}${(seq++).toString(36)}`;
export const hang = (recipe: string, t: number, a: number, more: Partial<Hung> = {}): Hung => ({ id: uid(), recipe, t, a, finish: 'lacquer', colorway: 'original', mm: 74, flatBase: false, hollow: false, ...more });

export function starter(year = 'goat'): TreeState {
  const D = Math.PI / 180;
  return {
    species: 'kumquat', heightCm: 80, density: 'classic', tint: 'warm', couplet: [...COUPLETS[year === 'goat' ? 0 : 1].lines], night: false, topper: year, custom: [], greeting: { to: '', from: '', msg: '' },
    hung: [
      hang('lantern', 0.63, -14 * D), hang('koi', 0.42, 24 * D, { mm: 80 }), hang('angpow', 0.3, -26 * D), hang('ingot', 0.13, 4 * D, { finish: 'gold', mm: 50 }),
      hang('pineapple', 0.12, 42 * D, { mm: 84 }), hang('lion', 0.1, -42 * D, { mm: 82 }), hang('fu', 0.68, 38 * D, { mm: 84 }), hang('gourd', 0.5, -52 * D),
      hang('knot', 0.38, 92 * D, { mm: 88 }), hang('lantern', 0.6, 140 * D), hang('mandarin', 0.14, 118 * D, { mm: 58 }), hang('plum', 0.32, 168 * D),
      hang('coin', 0.5, 208 * D, { finish: 'gold' }), hang('dumpling', 0.14, 196 * D, { mm: 52, finish: 'porcelain' }), hang('firecrackers', 0.3, 236 * D, { mm: 86 }), hang('drum', 0.12, 262 * D),
      hang('mahjong', 0.55, 262 * D, { mm: 60 }), hang('cloud', 0.24, 64 * D, { mm: 48, finish: 'porcelain' }),
    ],
  };
}

export const recipeOf = (s: TreeState, id: string): Recipe | undefined => byId.get(id) ?? s.custom.find((r) => r.id === id);

// ---------- Sharing: the whole tree travels in the link ----------

const FINISH: FinishId[] = ['lacquer', 'porcelain', 'silk', 'gold', 'jade', 'glow'];
const COLOR: Colorway[] = ['original', 'vermilion', 'kumquat', 'cobalt', 'peach', 'ink'];
const SPECIES: Species[] = ['kumquat', 'peach', 'willow'];
const DENSITY: Density[] = ['quiet', 'classic', 'huat'];
const TINT: LightTint[] = ['warm', 'red', 'festive'];
const pick = <T>(list: T[], i: unknown): T => list[typeof i === 'number' && list[i] !== undefined ? i : 0];
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

export function encode(s: TreeState): string {
  const used = new Set([...s.hung.map((h) => h.recipe), s.topper ?? '']);
  const pack = [
    1, SPECIES.indexOf(s.species), s.heightCm, DENSITY.indexOf(s.density), TINT.indexOf(s.tint), s.night ? 1 : 0, s.couplet, s.topper ?? 0,
    s.hung.map((h) => [h.recipe, Math.round(h.t * 1000), Math.round((((h.a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * 1000), FINISH.indexOf(h.finish), COLOR.indexOf(h.colorway), h.mm, (h.flatBase ? 1 : 0) + (h.hollow ? 2 : 0)]),
    s.custom.filter((r) => used.has(r.id)), [s.greeting.to, s.greeting.from, s.greeting.msg],
  ];
  const raw = deflateSync(strToU8(JSON.stringify(pack)), { level: 9 });
  let bin = ''; for (const b of raw) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Links come from strangers: everything is checked and clamped before use. */
export function decode(code: string): TreeState | null {
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    if (bin.length > 200_000) return null;
    const out = inflateSync(Uint8Array.from(bin, (c) => c.charCodeAt(0)), { out: new Uint8Array(1_500_000) });
    const p = JSON.parse(strFromU8(out)) as unknown[];
    if (!Array.isArray(p) || p[0] !== 1) return null;
    const custom = (Array.isArray(p[9]) ? p[9] : []).slice(0, 24).flatMap((r) => { const v = validateRecipe(r); return v.recipe && !byId.has(v.recipe.id) ? [v.recipe] : []; });
    const known = (id: unknown): id is string => typeof id === 'string' && (byId.has(id) || custom.some((r) => r.id === id));
    const c = Array.isArray(p[6]) ? p[6] : [], g = Array.isArray(p[10]) ? p[10] : [];
    return {
      species: pick(SPECIES, p[1]), heightCm: num(p[2], 40, 240, 90), density: pick(DENSITY, p[3]), tint: pick(TINT, p[4]), night: p[5] === 1,
      couplet: [text(c[0], 11), text(c[1], 11), text(c[2], 6)], topper: known(p[7]) ? p[7] : null, custom,
      hung: (Array.isArray(p[8]) ? p[8] : []).slice(0, 88).flatMap((h) => Array.isArray(h) && known(h[0]) ? [hang(h[0], num(h[1], 0, 1000, 300) / 1000, num(h[2], 0, 6284, 0) / 1000, { finish: pick(FINISH, h[3]), colorway: pick(COLOR, h[4]), mm: num(h[5], 25, 140, 74), flatBase: !!(num(h[6], 0, 3, 0) & 1), hollow: !!(num(h[6], 0, 3, 0) & 2) })] : []),
      greeting: { to: text(g[0], 40), from: text(g[1], 40), msg: text(g[2], 240) },
    };
  } catch { return null; }
}

const KEY = 'huat-tree/1';
export const save = (s: TreeState) => { try { localStorage.setItem(KEY, encode(s)); } catch { /* private window */ } };
export const load = (): TreeState | null => { try { const v = localStorage.getItem(KEY); return v ? decode(v) : null; } catch { return null; } };
export { LIBRARY };
