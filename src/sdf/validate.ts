/** Checks recipes that come from links, files or a language model before they reach the mesher. */
import { tr } from '../i18n';
import type { Blessing, Op, Part, Recipe, ShapeName, Vec2, Vec3 } from './types';

const SHAPES: ShapeName[] = ['sphere', 'ellipsoid', 'box', 'cylinder', 'cone', 'capsule', 'torus', 'lathe', 'extrude', 'tube', 'text', 'fan', 'group'];
const OPS: Op[] = ['add', 'blend', 'cut', 'intersect', 'paint', 'emboss', 'engrave'];
const BLESS: Blessing[] = ['fortune', 'prosperity', 'longevity', 'joy', 'wealth'];
const NEEDS: Record<ShapeName, (keyof Part)[]> = {
  sphere: ['r'], ellipsoid: ['radii'], box: ['size'], cylinder: ['r', 'h'], cone: ['r', 'h'], capsule: ['a', 'b', 'r'], torus: ['R', 'r'],
  lathe: ['points'], extrude: ['points', 'depth'], tube: ['path'], text: ['text', 'h'], fan: ['r2'], group: ['parts'],
};
const MAX_PARTS = 160;

export function validateRecipe(input: unknown): { recipe?: Recipe; errors: string[] } {
  const errors: string[] = [];
  let total = 0;
  const say = (m: string) => { if (errors.length < 12) errors.push(m); };
  const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  const n = (v: unknown, lo: number, hi: number): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : undefined);
  const vec = <T extends number[]>(v: unknown, len: number, lim = 200): T | undefined => (Array.isArray(v) && v.length === len && v.every((q) => typeof q === 'number' && Number.isFinite(q)) ? (v.map((q) => Math.min(lim, Math.max(-lim, q))) as T) : undefined);
  const list = <T extends number[]>(v: unknown, len: number): T[] | undefined => { if (!Array.isArray(v) || v.length < 2 || v.length > 120) return; const o = v.map((q) => vec<T>(q, len)); return o.every(Boolean) ? (o as T[]) : undefined; };
  const word = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : undefined);

  const part = (p: unknown, where: string, depth: number): Part | undefined => {
    if (++total > MAX_PARTS) { if (total === MAX_PARTS + 1) say(tr(`Too many parts: the limit is ${MAX_PARTS}`, `部件太多：最多 ${MAX_PARTS} 个`)); return; }
    if (!obj(p)) return void say(tr(`${where} is not an object`, `${where} 不是对象`));
    if (!SHAPES.includes(p.shape as ShapeName)) return void say(tr(`${where}: unknown shape ${JSON.stringify(p.shape)}. Use one of ${SHAPES.join(', ')}`, `${where}：没有 ${JSON.stringify(p.shape)} 这种形状，可用的有 ${SHAPES.join('、')}`));
    if (p.op !== undefined && !OPS.includes(p.op as Op)) return void say(tr(`${where}: unknown op ${JSON.stringify(p.op)}. Use one of ${OPS.join(', ')}`, `${where}：没有 ${JSON.stringify(p.op)} 这种操作，可用的有 ${OPS.join('、')}`));
    const shape = p.shape as ShapeName, out: Part = { shape };
    if (p.op) out.op = p.op as Op;
    const col = word(p.color, 24); if (col) out.color = col;
    const set = <K extends keyof Part>(k: K, v: Part[K] | undefined) => { if (v !== undefined) out[k] = v; };
    set('at', vec<Vec3>(p.at, 3)); set('rot', vec<Vec3>(p.rot, 3, 3600)); set('k', n(p.k, 0.05, 30)); set('raise', n(p.raise, 0, 8));
    for (const k of ['r', 'R', 'h', 'depth'] as const) set(k, n(p[k], 0.2, 150));
    set('r2', n(p.r2, 0, 150)); set('round', n(p.round, 0, 20)); set('angle', n(p.angle, 5, 340)); set('pleats', n(p.pleats, 1, 40)); set('amp', n(p.amp, 0, 8)); set('scale', n(p.scale, 0.05, 5));
    const size = vec<Vec3>(p.size, 3, 300); if (size) out.size = size.map((q) => Math.max(0.2, Math.abs(q))) as Vec3;
    set('a', vec<Vec3>(p.a, 3)); set('b', vec<Vec3>(p.b, 3)); set('points', list<Vec2>(p.points, 2)); set('path', list<Vec3>(p.path, 3));
    if (Array.isArray(p.radii) && p.radii.length <= 120 && p.radii.every((q) => typeof q === 'number' && Number.isFinite(q))) out.radii = p.radii.map((q: number) => Math.min(150, Math.max(0.2, q)));
    if (shape === 'ellipsoid' && out.radii?.length !== 3) delete out.radii;
    if (p.smooth === true) out.smooth = true; if (p.closed === true) out.closed = true; if (p.mirror === true) out.mirror = true;
    if (p.font === 'serif') out.font = 'serif'; set('text', word(p.text, 12));
    if (obj(p.ring)) { const c = n(p.ring.n, 1, 60); if (c) out.ring = { n: Math.round(c), axis: p.ring.axis === 'z' ? 'z' : 'y', phase: n(p.ring.phase, -360, 360) ?? 0 }; }
    if (obj(p.ribs)) { const c = n(p.ribs.n, 2, 60), d = n(p.ribs.depth, 0, 4); if (c && d) out.ribs = { n: Math.round(c), depth: d }; }
    if (obj(p.knurl)) { const c = n(p.knurl.n, 2, 60), q = n(p.knurl.pitch, 1, 60), d = n(p.knurl.depth, 0, 4); if (c && q && d) out.knurl = { n: Math.round(c), pitch: q, depth: d }; }
    if (obj(p.scales)) { const s = n(p.scales.size, 1, 40), d = n(p.scales.depth, 0, 3); if (s && d) out.scales = { size: s, depth: d }; }
    if (shape === 'group') { if (depth > 2) return void say(tr(`${where}: groups are nested too deeply`, `${where}：group 嵌套太深`)); if (Array.isArray(p.parts)) out.parts = p.parts.flatMap((q, i) => part(q, `${where}.parts[${i}]`, depth + 1) ?? []); }
    const missing = NEEDS[shape].filter((k) => out[k] === undefined);
    if (missing.length) return void say(tr(`${where} (${shape}) needs ${missing.join(', ')}`, `${where}（${shape}）缺少 ${missing.join('、')}`));
    if (shape === 'extrude' && out.points!.length < 3) return void say(tr(`${where} (extrude) needs at least 3 points`, `${where}（extrude）至少要有 3 个点`));
    return out;
  };

  if (!obj(input)) return { errors: [tr('The recipe is not a JSON object', '配方不是 JSON 对象')] };
  if (!Array.isArray(input.parts) || !input.parts.length) return { errors: [tr('The recipe has no "parts" list', '配方里没有 parts 列表')] };
  const parts = input.parts.flatMap((p, i) => part(p, `parts[${i}]`, 0) ?? []);
  if (!parts.some((p) => !p.op || p.op === 'add' || p.op === 'blend')) say(tr('Nothing solid: at least one part must use "add" or "blend"', '没有实体：至少要有一个部件用 add 或 blend'));
  const colors: Record<string, string> = {};
  if (obj(input.colors)) for (const [k, v] of Object.entries(input.colors).slice(0, 16)) if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) colors[k.slice(0, 24)] = v;
  if (!Object.keys(colors).length) { colors.main = '#c9151e'; colors.trim = '#e6ac3d'; }
  const roles = new Set(Object.keys(colors));
  const tidy = (ps: Part[]) => ps.forEach((p) => { if (p.color && !roles.has(p.color) && !/^#[0-9a-f]{6}$/i.test(p.color)) p.color = [...roles][0]; if (p.parts) tidy(p.parts); });
  tidy(parts);
  if (errors.length) return { errors };
  const stretch = vec<Vec3>(input.stretch, 3)?.map((q) => Math.min(3, Math.max(0.3, q))) as Vec3 | undefined, twist = n(input.twist, -60, 60), loop = input.loop === false ? false : vec<Vec3>(input.loop, 3);
  return {
    errors,
    recipe: {
      id: (word(input.id, 60) ?? 'custom').replace(/[^\p{L}\p{N}_-]+/gu, '-') || 'custom', name: word(input.name, 60) || 'Ornament', zh: word(input.zh, 16) ?? '', meaning: word(input.meaning, 240) ?? '',
      ...(word(input.zhName, 60) ? { zhName: word(input.zhName, 60) } : {}), ...(word(input.zhMeaning, 240) ? { zhMeaning: word(input.zhMeaning, 240) } : {}),
      blessing: BLESS.includes(input.blessing as Blessing) ? (input.blessing as Blessing) : 'joy', colors, parts,
      ...(stretch ? { stretch } : {}), ...(twist ? { twist } : {}), ...(loop !== undefined ? { loop } : {}),
      ...(Array.isArray(input.tags) ? { tags: input.tags.filter((t): t is string => typeof t === 'string').slice(0, 24).map((t) => t.slice(0, 30)) } : {}),
    },
  };
}
