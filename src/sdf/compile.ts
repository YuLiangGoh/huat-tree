/** Turns a recipe into a signed distance field: negative inside, positive outside. */
import { glyphKey, type GlyphField, type GlyphMap, type Part, type Recipe, type Vec2, type Vec3 } from './types';

type Dist = (x: number, y: number, z: number) => number;

export interface Field {
  /** Signed distance in mm. Also sets `color`. */
  eval(x: number, y: number, z: number, from?: number): number;
  color: number;
  palette: string[];
  min: Vec3;
  max: Vec3;
  /** How much the field can over-report distance; used to cull safely. */
  slack: number;
  /** Limits `eval` to the parts that matter within `r` of a point, and returns them for `use`. */
  focus?(x: number, y: number, z: number, r: number): unknown;
  /** Restores a set returned by `focus`, or every part when given nothing. */
  use?(set?: unknown): void;
}

const { abs, max, min, sqrt, sin, cos, atan2, PI, floor } = Math;
/** Math.hypot guards against overflow and is many times slower. */
const hypot = (x: number, y: number, z = 0) => sqrt(x * x + y * y + z * z);
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export function smoothPath<T extends number[]>(pts: T[], closed: boolean, steps = 6): T[] {
  const n = pts.length;
  if (n < 3) return pts;
  const out: T[] = [];
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push(p1.map((_, k) =>
        0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
          (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)) as T);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/** Signed distance to a closed polygon. `open` skips the last edge's distance, keeping its sign. */
function polygon(pts: Vec2[], open = false): (x: number, y: number) => number {
  const n = pts.length;
  const X = Float64Array.from(pts, (p) => p[0]);
  const Y = Float64Array.from(pts, (p) => p[1]);
  return (x, y) => {
    let best = Infinity;
    let inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = X[i], yi = Y[i], ex = X[j] - xi, ey = Y[j] - yi, wx = x - xi, wy = y - yi;
      if (!(open && i === 0)) {
        const len = ex * ex + ey * ey;
        const t = len > 0 ? clamp((wx * ex + wy * ey) / len, 0, 1) : 0;
        const dx = wx - ex * t, dy = wy - ey * t;
        const d = dx * dx + dy * dy;
        if (d < best) best = d;
      }
      if (yi > y !== Y[j] > y && x < ((X[j] - xi) * (y - yi)) / (Y[j] - yi) + xi) inside = !inside;
    }
    return inside ? -sqrt(best) : sqrt(best);
  };
}

const prism = (d2: number, z: number, half: number, round: number) => {
  const wx = d2 + round, wy = abs(z) - half + round;
  return min(max(wx, wy), 0) + hypot(max(wx, 0), max(wy, 0)) - round;
};

function sampleGlyph(g: GlyphField, u: number, v: number): number {
  // u, v in glyph units, centred. Outside the grid, add the distance to its edge.
  const gw = g.w / g.h;
  const cu = clamp(u, -gw / 2, gw / 2), cv = clamp(v, -0.5, 0.5);
  const fx = clamp((cu / gw + 0.5) * g.w - 0.5, 0, g.w - 1.001);
  const fy = clamp((0.5 - cv) * g.h - 0.5, 0, g.h - 1.001);
  const ix = floor(fx), iy = floor(fy), tx = fx - ix, ty = fy - iy, i = iy * g.w + ix, D = g.data;
  const d = (D[i] * (1 - tx) + D[i + 1] * tx) * (1 - ty) + (D[i + g.w] * (1 - tx) + D[i + g.w + 1] * tx) * ty;
  const ox = u - cu, oy = v - cv;
  return ox || oy ? max(d, 0) + hypot(ox, oy) : d;
}

interface Shape {
  d: Dist;
  /** Bounding sphere radius around the part's origin, and an optional centre. */
  R: number;
  c?: Vec3;
  slack?: number;
  /** Groups carry their own colours. */
  tint?: () => number;
}

function shape(p: Part, glyphs: GlyphMap, colors: Record<string, string>, palette: string[]): Shape {
  const r = p.r ?? 10;
  const round = p.round ?? 0;
  switch (p.shape) {
    case 'sphere':
      return { d: (x, y, z) => sqrt(x * x + y * y + z * z) - r, R: r };
    case 'ellipsoid': {
      const [a, b, c] = (p.radii ?? [r, r, r]) as Vec3;
      const m = min(a, b, c), M = max(a, b, c);
      return {
        d: (x, y, z) => {
          const k0 = sqrt((x * x) / (a * a) + (y * y) / (b * b) + (z * z) / (c * c));
          if (k0 < 0.05) return -m;
          const k1 = sqrt((x * x) / (a ** 4) + (y * y) / (b ** 4) + (z * z) / (c ** 4));
          return (k0 * (k0 - 1)) / k1;
        },
        R: M,
        slack: min(M / m, 3),
      };
    }
    case 'box': {
      const [sx, sy, sz] = p.size ?? [r, r, r];
      const hx = sx / 2 - round, hy = sy / 2 - round, hz = sz / 2 - round;
      return {
        d: (x, y, z) => {
          const qx = abs(x) - hx, qy = abs(y) - hy, qz = abs(z) - hz;
          return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - round;
        },
        R: hypot(sx, sy, sz) / 2,
      };
    }
    case 'cylinder': {
      const h = (p.h ?? r) / 2;
      return { d: (x, y, z) => prism(sqrt(x * x + z * z) - r, y, h, round), R: hypot(r, h) };
    }
    case 'cone': {
      const h = (p.h ?? r) / 2, r2 = p.r2 ?? 0;
      const poly = polygon([[0, -h], [r - round, -h + round], [max(r2 - round, 0.01), h - round], [0, h]], true);
      return { d: (x, y, z) => poly(sqrt(x * x + z * z), y) - round, R: hypot(max(r, r2), h) };
    }
    case 'capsule': {
      const a = p.a ?? [0, 0, 0], b = p.b ?? [0, 10, 0], r2 = p.r2 ?? r;
      const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], bb = bx * bx + by * by + bz * bz || 1e-9;
      const c: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      return {
        d: (x, y, z) => {
          const px = x - a[0], py = y - a[1], pz = z - a[2];
          const t = clamp((px * bx + py * by + pz * bz) / bb, 0, 1);
          return hypot(px - bx * t, py - by * t, pz - bz * t) - (r + (r2 - r) * t);
        },
        R: sqrt(bb) / 2 + max(r, r2),
        c,
        slack: 1.2,
      };
    }
    case 'torus': {
      const R = p.R ?? 10;
      return { d: (x, y, z) => hypot(sqrt(x * x + z * z) - R, y) - r, R: R + r };
    }
    case 'lathe': {
      const src = p.points ?? [];
      const pts = p.smooth ? smoothPath(src, false) : src;
      const full: Vec2[] = [[0, pts[0][1]], ...pts, [0, pts[pts.length - 1][1]]];
      const poly = polygon(full, true);
      return {
        d: (x, y, z) => poly(sqrt(x * x + z * z), y) - round,
        R: max(...full.map((q) => hypot(q[0], q[1]))) + round,
      };
    }
    case 'extrude': {
      const src = p.points ?? [];
      const pts = p.smooth ? smoothPath(src, true) : src;
      const poly = polygon(pts);
      const half = (p.depth ?? 4) / 2;
      return { d: (x, y, z) => prism(poly(x, y), z, half, round), R: hypot(max(...pts.map((q) => hypot(q[0], q[1]))), half) };
    }
    case 'tube': {
      const src = p.path ?? [];
      const closed = !!p.closed;
      let radii = p.radii ?? src.map(() => r);
      const tagged = src.map((q, i) => [...q, radii[i] ?? r]);
      let pts = p.smooth ? smoothPath(tagged, closed) : tagged;
      if (closed) pts = [...pts, pts[0]];
      radii = pts.map((q) => q[3]);
      const n = pts.length;
      const F = Float64Array.from(pts.flat());
      const c: Vec3 = [0, 1, 2].map((k) => (min(...pts.map((q) => q[k])) + max(...pts.map((q) => q[k]))) / 2) as Vec3;
      return {
        d: (x, y, z) => {
          let best = Infinity;
          for (let i = 0; i < n - 1; i++) {
            const o = i * 4;
            const ax = F[o], ay = F[o + 1], az = F[o + 2], ar = F[o + 3];
            const bx = F[o + 4] - ax, by = F[o + 5] - ay, bz = F[o + 6] - az;
            const px = x - ax, py = y - ay, pz = z - az;
            const bb = bx * bx + by * by + bz * bz || 1e-9;
            const t = clamp((px * bx + py * by + pz * bz) / bb, 0, 1);
            const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t;
            const d = sqrt(dx * dx + dy * dy + dz * dz) - (ar + (F[o + 7] - ar) * t);
            if (d < best) best = d;
          }
          return best;
        },
        R: max(...pts.map((q) => hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) + q[3])),
        c,
        slack: 1.2,
      };
    }
    case 'text': {
      const g = glyphs[glyphKey(p.text ?? '', p.font)];
      const H = p.h ?? 20, half = (p.depth ?? 4) / 2;
      if (!g) return { d: () => 1e3, R: 0 };
      return { d: (x, y, z) => prism(sampleGlyph(g, x / H, y / H) * H, z, half, round), R: hypot((H * g.w) / g.h, H, half * 2) / 2 };
    }
    case 'group': {
      const sub = compile({ parts: p.parts ?? [], colors }, glyphs, palette), s = p.scale ?? 1;
      const c = [0, 1, 2].map((i) => ((sub.min[i] + sub.max[i]) / 2) * s) as Vec3;
      return {
        d: (x, y, z) => sub.eval(x / s, y / s, z / s) * s,
        R: (hypot(sub.max[0] - sub.min[0], sub.max[1] - sub.min[1], sub.max[2] - sub.min[2]) / 2) * s,
        c,
        slack: sub.slack,
        tint: () => sub.color,
      };
    }
    case 'fan': {
      const r2 = p.r2 ?? 30, half = ((p.angle ?? 140) * PI) / 360, amp = p.amp ?? 1.5, th = (p.depth ?? 2) / 2, n = p.pleats ?? 10;
      return {
        d: (x, y, z) => {
          const rr = hypot(x, y), th0 = atan2(x, y);
          const side = (abs(th0) - half) * min(rr, r2);
          const u = (th0 / (2 * half)) * n;
          const tri = abs(u - floor(u) - 0.5) * 4 - 1;
          const sheet = (abs(z - amp * tri * min(rr / r2, 1)) - th) * 0.72;
          return max(side, rr - r2, r - rr, sheet);
        },
        R: r2 + amp + th,
      };
    }
  }
}

interface Compiled {
  op: NonNullable<Part['op']>;
  color: number;
  k: number;
  raise: number;
  tint?: () => number;
  d: Dist;
  /** Lower bound on distance, cheap. */
  far: Dist;
}

const rad = PI / 180;

export function compile(recipe: Pick<Recipe, 'parts' | 'colors'>, glyphs: GlyphMap = {}, palette: string[] = []): Field {
  const colorIndex = (c: string) => {
    const i = palette.indexOf(c);
    return i >= 0 ? i : palette.push(c) - 1;
  };
  const first = Object.keys(recipe.colors)[0] ?? 'main';
  let slack = 1;
  const lo: Vec3 = [Infinity, Infinity, Infinity], hi: Vec3 = [-Infinity, -Infinity, -Infinity];

  const parts: Compiled[] = recipe.parts.map((p) => {
    const s = shape(p, glyphs, recipe.colors, palette);
    slack = max(slack, s.slack ?? 1);
    const [tx, ty, tz] = p.at ?? [0, 0, 0];
    const [rx, ry, rz] = (p.rot ?? [0, 0, 0]).map((v) => v * rad);
    // Rows of the inverse rotation (Rz Ry Rx) transposed.
    const cx = cos(rx), sx = sin(rx), cy = cos(ry), sy = sin(ry), cz = cos(rz), sz = sin(rz);
    const m = [
      cy * cz, cy * sz, -sy,
      sx * sy * cz - cx * sz, sx * sy * sz + cx * cz, sx * cy,
      cx * sy * cz + sx * sz, cx * sy * sz - sx * cz, cx * cy,
    ];
    const rotated = !!(rx || ry || rz);
    let bump = 0;
    let local = s.d;
    if (p.ribs) {
      const { n, depth } = p.ribs, base = local;
      bump += depth;
      local = (x, y, z) => {
        const rr = hypot(x, z);
        return base(x, y, z) - depth * (1 - 2 * abs(cos((atan2(z, x) * n) / 2)) ** 6) * min(rr / (depth * n * 0.5 + 0.1), 1);
      };
    }
    if (p.knurl) {
      const { n, pitch, depth } = p.knurl, base = local;
      bump += depth;
      local = (x, y, z) => {
        const u = (atan2(z, x) / (2 * PI)) * n, v = y / pitch;
        const a = u + v, b = u - v;
        const f = max(abs(a - floor(a) - 0.5), abs(b - floor(b) - 0.5)) * 2;
        return (base(x, y, z) - depth * (1 - f * f) * min(hypot(x, z) / 5, 1)) * 0.85;
      };
    }
    if (p.scales) {
      const { size, depth } = p.scales, base = local;
      bump += depth;
      local = (x, y, z) => {
        // Rows of overlapping discs; the disc whose centre is furthest forward wins.
        let best = 0;
        const row = floor(x / size);
        for (let i = row; i >= row - 1; i--) {
          const off = i & 1 ? 0.5 : 0;
          const cyy = (floor(y / size - off) + off + 0.5) * size;
          const q = hypot(x - i * size, (y - cyy) * 1.1) / size;
          if (q < 1.02) { best = 0.35 + 0.65 * q; break; }
        }
        return (base(x, y, z) - depth * best) * 0.8;
      };
    }
    const placed: Dist = rotated
      ? (x, y, z) => {
          const X = x - tx, Y = y - ty, Z = z - tz;
          return local(m[0] * X + m[1] * Y + m[2] * Z, m[3] * X + m[4] * Y + m[5] * Z, m[6] * X + m[7] * Y + m[8] * Z);
        }
      : (x, y, z) => local(x - tx, y - ty, z - tz);

    // Bounding sphere centre in recipe space, before mirroring and ringing.
    const c = s.c ?? [0, 0, 0];
    const C: Vec3 = [
      tx + m[0] * c[0] + m[3] * c[1] + m[6] * c[2],
      ty + m[1] * c[0] + m[4] * c[1] + m[7] * c[2],
      tz + m[2] * c[0] + m[5] * c[1] + m[8] * c[2],
    ];
    const R = s.R + bump;
    const bound: Dist = (x, y, z) => hypot(x - C[0], y - C[1], z - C[2]) - R;

    let d = placed, far = bound;
    if (p.ring && p.ring.n > 1) {
      const { n, axis = 'y', phase = 0 } = p.ring;
      const step = (2 * PI) / n, ph = phase * rad;
      const spin = (f: Dist): Dist => (x, y, z) => {
        const u = axis === 'y' ? z : x, v = axis === 'y' ? x : y;
        const ang = atan2(v, u) - ph, rr = hypot(u, v);
        const sector = floor(ang / step + 0.5);
        const f1 = ang - sector * step;
        const f2 = f1 > 0 ? f1 - step : f1 + step;
        const e = (q: number) => {
          const cu = cos(q) * rr, cv = sin(q) * rr;
          return axis === 'y' ? f(cv, y, cu) : f(cu, cv, z);
        };
        return min(e(f1), e(f2));
      };
      d = spin(placed);
      far = spin(bound);
    }
    if (p.mirror) {
      const d0 = d, f0 = far;
      d = (x, y, z) => min(d0(x, y, z), d0(-x, y, z));
      far = (x, y, z) => min(f0(x, y, z), f0(-x, y, z));
    }

    const op = p.op ?? 'add';
    if (op === 'add' || op === 'blend') {
      const spread = p.ring ? (p.ring.axis === 'z' ? hypot(C[0], C[1]) : hypot(C[0], C[2])) : 0;
      for (let i = 0; i < 3; i++) {
        const swept = p.ring && i !== (p.ring.axis === 'z' ? 2 : 1);
        const lowC = swept ? -spread : C[i], highC = swept ? spread : C[i];
        const l = lowC - R, h = highC + R;
        lo[i] = min(lo[i], l, p.mirror && i === 0 ? -h : l);
        hi[i] = max(hi[i], h, p.mirror && i === 0 ? -l : h);
      }
    }
    return { op, color: colorIndex(p.color ?? first), k: p.k ?? (op === 'blend' ? 3 : 0), raise: p.raise ?? 0.8, tint: s.tint, d, far };
  });

  let active = parts;
  const field: Field = {
    use(set) { active = (set as Compiled[] | undefined) ?? parts; },
    focus(x, y, z, r) {
      // The same early exits as `eval`, taken only when they hold everywhere in the ball.
      const reach = r * (1 + slack), near: Compiled[] = [];
      let D = 1e3;
      for (const p of parts) {
        const f = p.far(x, y, z);
        const skip = p.op === 'paint' ? f > r : p.op === 'cut' ? -f + reach < D - p.k : p.op === 'engrave' ? f > r && f - reach > -D : p.op !== 'intersect' && f - reach > D + p.k;
        if (skip) continue;
        near.push(p);
        active = [p];
        // Fold this part into the running distance exactly as `eval` would.
        D = field.eval(x, y, z, D);
      }
      return (active = near);
    },
    color: 0,
    palette,
    min: lo.map((v) => v - 1.5) as Vec3,
    max: hi.map((v) => v + 1.5) as Vec3,
    slack,
    eval(x, y, z, from = 1e3) {
      let D = from, col = 0;
      for (let i = 0; i < active.length; i++) {
        const p = active[i];
        const f = p.far(x, y, z);
        switch (p.op) {
          case 'add': {
            if (f > D) break;
            const d = p.d(x, y, z);
            if (d < D) { D = d; col = p.tint ? p.tint() : p.color; }
            break;
          }
          case 'blend': {
            if (f > D + p.k) break;
            const d = p.d(x, y, z);
            const h = max(p.k - abs(D - d), 0) / p.k;
            if (d < D) col = p.tint ? p.tint() : p.color;
            D = min(D, d) - h * h * p.k * 0.25;
            break;
          }
          case 'cut': {
            if (-f < D - p.k) break;
            const d = -p.d(x, y, z);
            if (d > D) col = p.color;
            const h = p.k > 0 ? max(p.k - abs(D - d), 0) / p.k : 0;
            D = max(D, d) + h * h * p.k * 0.25;
            break;
          }
          case 'intersect': {
            const d = p.d(x, y, z);
            if (d > D) { D = d; }
            break;
          }
          case 'paint':
            if (f < 0 && p.d(x, y, z) < 0) col = p.color;
            break;
          case 'emboss': {
            if (f > D) break;
            const d = max(p.d(x, y, z), D - p.raise);
            if (d < D) { D = d; col = p.color; }
            break;
          }
          case 'engrave': {
            if (f > 0 && f > -D) break;
            const d = -max(p.d(x, y, z), -D - p.raise);
            if (d > D) { D = d; col = p.color; }
            break;
          }
        }
      }
      field.color = col;
      return D;
    },
  };
  return field;
}
