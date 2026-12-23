/** Small helpers that keep recipes readable. They only return plain JSON parts. */
import type { Part, Vec2, Vec3 } from '../sdf/types';

type X = Partial<Part>;
export const ball = (r: number, at: Vec3, color: string, x: X = {}): Part => ({ shape: 'sphere', r, at, color, ...x });
export const egg = (radii: Vec3, at: Vec3, color: string, x: X = {}): Part => ({ shape: 'ellipsoid', radii, at, color, ...x });
export const box = (size: Vec3, at: Vec3, color: string, x: X = {}): Part => ({ shape: 'box', size, at, color, round: 0.8, ...x });
export const cyl = (r: number, h: number, at: Vec3, color: string, x: X = {}): Part => ({ shape: 'cylinder', r, h, at, color, round: 0.4, ...x });
export const disc = (r: number, h: number, at: Vec3, color: string, x: X = {}): Part => cyl(r, h, at, color, { rot: [90, 0, 0], ...x });
export const rod = (a: Vec3, b: Vec3, r: number, r2: number, color: string, x: X = {}): Part => ({ shape: 'capsule', a, b, r, r2, color, ...x });
export const hoop = (R: number, r: number, at: Vec3, color: string, x: X = {}): Part => ({ shape: 'torus', R, r, at, color, ...x });
export const spin = (points: Vec2[], color: string, x: X = {}): Part => ({ shape: 'lathe', points, color, smooth: true, ...x });
export const cutout = (points: Vec2[], depth: number, at: Vec3, color: string, x: X = {}): Part => ({ shape: 'extrude', points, depth, at, color, round: 0.6, smooth: true, ...x });
export const wire = (path: Vec3[], r: number, color: string, x: X = {}): Part => ({ shape: 'tube', path, r, color, smooth: true, ...x });
export const glyph = (text: string, h: number, at: Vec3, color: string, x: X = {}): Part => ({ shape: 'text', text, h, at, color, depth: 3, round: 0.2, ...x });

/** Silk tassel hanging from y. */
export const tassel = (y: number, len = 17, color = 'main', at: [number, number] = [0, 0]): Part[] => [
  rod([at[0], y + 3, at[1]], [at[0], y - 2, at[1]], 1.3, 1.3, 'trim'),
  ball(2.7, [at[0], y - 2.5, at[1]], 'trim'),
  { shape: 'cone', r: 4.1, r2: 2.1, h: len, at: [at[0], y - 4 - len / 2, at[1]], color, round: 0.5, ribs: { n: 9, depth: 0.45 } },
  hoop(2.4, 0.7, [at[0], y - 6.6, at[1]], 'trim'),
];

/** A tied ribbon bow, facing front. */
export const bow = (at: Vec3, s: number, color = 'main'): Part[] => [
  egg([4.4 * s, 2.7 * s, 1.7 * s], [at[0] + 4.2 * s, at[1] + 0.7 * s, at[2]], color, { rot: [0, 0, 18], mirror: true }),
  rod([at[0] + 0.6, at[1], at[2]], [at[0] + 4 * s, at[1] - 7 * s, at[2] + 0.2], 1 * s, 1.5 * s, color, { mirror: true }),
  ball(1.9 * s, at, color),
];

/** Logarithmic curl in the XY plane, from outside to centre. */
export const curl = (cx: number, cy: number, z: number, r0: number, r1: number, start: number, turns: number, dir = 1): Vec3[] => {
  const out: Vec3[] = [];
  const n = Math.ceil(turns * 9);
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = ((start + dir * turns * 360 * t) * Math.PI) / 180, r = r0 + (r1 - r0) * t;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]);
  }
  return out;
};
