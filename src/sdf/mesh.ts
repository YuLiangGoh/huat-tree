/** Marching cubes over a signed distance field, plus the checks a printer cares about. */
import { triTable } from 'three/examples/jsm/objects/MarchingCubes.js';
import { compile, type Field } from './compile';
import type { BuildOptions, GlyphMap, MeshData, PrintReport, Recipe, Vec3 } from './types';

const TRI = triTable;
const { abs, max, min, sqrt, ceil, floor } = Math;
/** Math.hypot guards against overflow and is many times slower. */
const hypot = (x: number, y: number, z = 0) => sqrt(x * x + y * y + z * z);
const BLOCK = 4;

// Edge -> [corner offset x, y, z, axis]
const EDGE = [
  [0, 0, 0, 0], [1, 0, 0, 1], [0, 1, 0, 0], [0, 0, 0, 1],
  [0, 0, 1, 0], [1, 0, 1, 1], [0, 1, 1, 0], [0, 0, 1, 1],
  [0, 0, 0, 2], [1, 0, 0, 2], [1, 1, 0, 2], [0, 1, 0, 2],
];

class Grow<T extends Float32Array | Uint32Array | Uint8Array> {
  n = 0;
  constructor(public a: T, private make: (n: number) => T) {}
  push(v: number) {
    if (this.n === this.a.length) {
      const b = this.make(this.a.length * 2);
      b.set(this.a as never);
      this.a = b;
    }
    this.a[this.n++] = v;
  }
  done(): T {
    return this.a.slice(0, this.n) as T;
  }
}
const f32 = () => new Grow(new Float32Array(3 << 13), (n) => new Float32Array(n));
const u32 = () => new Grow(new Uint32Array(3 << 14), (n) => new Uint32Array(n));
const u8 = () => new Grow(new Uint8Array(1 << 13), (n) => new Uint8Array(n));

function polygonise(field: Field, voxel: number) {
  const { min: lo, max: hi } = field;
  const dims = [0, 1, 2].map((i) => max(BLOCK, ceil((hi[i] - lo[i]) / voxel / BLOCK) * BLOCK) + 1);
  const [nx, ny, nz] = dims;
  const V = new Float32Array(nx * ny * nz), bw = ceil(nx / BLOCK), bh = ceil(ny / BLOCK), near: unknown[] = [];
  const reach = (hypot(BLOCK, BLOCK, BLOCK) / 2 + 1) * voxel;

  // Sample only blocks the surface can reach; far blocks just need the right sign.
  for (let bz = 0; bz < nz; bz += BLOCK)
    for (let by = 0; by < ny; by += BLOCK)
      for (let bx = 0; bx < nx; bx += BLOCK) {
        const c = field.eval(lo[0] + (bx + BLOCK / 2) * voxel, lo[1] + (by + BLOCK / 2) * voxel, lo[2] + (bz + BLOCK / 2) * voxel);
        const skip = abs(c) > reach * field.slack;
        if (!skip) near[((bz / BLOCK) * bh + by / BLOCK) * bw + bx / BLOCK] = field.focus?.(lo[0] + (bx + BLOCK / 2) * voxel, lo[1] + (by + BLOCK / 2) * voxel, lo[2] + (bz + BLOCK / 2) * voxel, reach + voxel);
        const ez = min(bz + BLOCK, nz), ey = min(by + BLOCK, ny), ex = min(bx + BLOCK, nx);
        for (let z = bz; z < ez; z++)
          for (let y = by; y < ey; y++) {
            let o = (z * ny + y) * nx + bx;
            for (let x = bx; x < ex; x++, o++) {
              if (skip) V[o] = c;
              else {
                let d = field.eval(lo[0] + x * voxel, lo[1] + y * voxel, lo[2] + z * voxel);
                // Never exactly on the surface, or triangles collapse.
                if (abs(d) < 1e-4) d = 1e-4;
                V[o] = d;
              }
            }
          }
        field.use?.();
      }
  /** Narrows the field to whatever matters around a point on the surface. */
  const zoom = (x: number, y: number, z: number) => field.use?.(near[(floor((z - lo[2]) / voxel / BLOCK) * bh + floor((y - lo[1]) / voxel / BLOCK)) * bw + floor((x - lo[0]) / voxel / BLOCK)]);

  const pos = f32(), idx = u32(), col = u8();
  const slice = nx * ny * 3;
  let cur = new Int32Array(slice).fill(-1), next = new Int32Array(slice).fill(-1);
  const strideOf = [1, nx, nx * ny];
  const p = [0, 0, 0];

  const vertex = (x: number, y: number, z: number, axis: number, o: number) => {
    let a = V[o], b = V[o + strideOf[axis]];
    let t0 = 0, t1 = 1, t = a / (a - b);
    p[0] = lo[0] + x * voxel; p[1] = lo[1] + y * voxel; p[2] = lo[2] + z * voxel;
    const base = p[axis];
    zoom(p[0], p[1], p[2]);
    // Two false-position steps put the vertex on the true surface, not the chord.
    for (let i = 0; i < 2; i++) {
      p[axis] = base + t * voxel;
      const d = field.eval(p[0], p[1], p[2]);
      if (d < 0 === a < 0) { a = d; t0 = t; } else { b = d; t1 = t; }
      if (a === b) break;
      t = t0 + ((t1 - t0) * a) / (a - b);
    }
    t = min(0.985, max(0.015, t));
    p[axis] = base + t * voxel;
    field.eval(p[0], p[1], p[2]);
    pos.push(p[0]); pos.push(p[1]); pos.push(p[2]);
    col.push(field.color);
    return pos.n / 3 - 1;
  };

  const ids = new Int32Array(12);
  for (let z = 0; z < nz - 1; z++) {
    for (let y = 0; y < ny - 1; y++) {
      let o = (z * ny + y) * nx;
      for (let x = 0; x < nx - 1; x++, o++) {
        let c = 0;
        if (V[o] < 0) c |= 1;
        if (V[o + 1] < 0) c |= 2;
        if (V[o + 1 + nx] < 0) c |= 4;
        if (V[o + nx] < 0) c |= 8;
        const oz = o + nx * ny;
        if (V[oz] < 0) c |= 16;
        if (V[oz + 1] < 0) c |= 32;
        if (V[oz + 1 + nx] < 0) c |= 64;
        if (V[oz + nx] < 0) c |= 128;
        if (c === 0 || c === 255) continue;
        ids.fill(-1);
        for (let t = c * 16; TRI[t] !== -1; t += 3) {
          for (let k = 0; k < 3; k++) {
            const e = TRI[t + k];
            if (ids[e] < 0) {
              const [dx, dy, dz, axis] = EDGE[e];
              const buf = dz ? next : cur;
              const key = ((y + dy) * nx + x + dx) * 3 + axis;
              if (buf[key] < 0) buf[key] = vertex(x + dx, y + dy, z + dz, axis, o + dx + dy * nx + dz * nx * ny);
              ids[e] = buf[key];
            }
          }
          // Negative-inside wants the opposite winding from the table's.
          idx.push(ids[TRI[t]]); idx.push(ids[TRI[t + 2]]); idx.push(ids[TRI[t + 1]]);
        }
      }
    }
    [cur, next] = [next, cur];
    next.fill(-1);
  }
  return { positions: pos.done(), indices: idx.done(), colors: col.done(), zoom };
}

function signedVolume(P: Float32Array, I: Uint32Array) {
  let v = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]);
  }
  return v / 6;
}

/** Counts edges that do not have exactly one partner running the other way. */
export function openEdges(I: Uint32Array, vertexCount: number): number {
  const seen = new Map<number, number>();
  for (let t = 0; t < I.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const a = I[t + k], b = I[t + ((k + 1) % 3)];
      const key = a * vertexCount + b;
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
  let bad = 0;
  for (const [key, n] of seen) {
    const b = key % vertexCount, a = (key - b) / vertexCount;
    if (seen.get(b * vertexCount + a) !== n) bad++;
  }
  return bad;
}

/** Groups triangles into connected shells and measures each. Cavities come out negative. */
function shells(P: Float32Array, I: Uint32Array) {
  const parent = new Uint32Array(P.length / 3).map((_, i) => i);
  const find = (i: number) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  for (let t = 0; t < I.length; t += 3) { const a = find(I[t]); parent[find(I[t + 1])] = a; parent[find(I[t + 2])] = find(a); }
  const vols = new Map<number, number>();
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, r = find(I[t]);
    vols.set(r, (vols.get(r) ?? 0) + (P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])) / 6);
  }
  return { find, vols };
}

/**
 * Fills sealed pockets where parts meet, and drops specks too small to print. After hollowing or
 * flattening, which can leave offcuts, anything loose under 2% of the main piece goes too.
 */
function sweep(m: { positions: Float32Array; indices: Uint32Array; colors: Uint8Array }, trimmed: boolean) {
  const { find, vols } = shells(m.positions, m.indices), most = max(...vols.values()), least = trimmed ? max(0.5, most * 0.02) : 0.5, crumbs = new Set([...vols].filter(([, v]) => v < least).map(([r]) => r));
  if (!crumbs.size) return m;
  const to = new Int32Array(m.colors.length).fill(-1), pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (const i of m.indices) {
    if (crumbs.has(find(i))) continue;
    if (to[i] < 0) { to[i] = col.length; col.push(m.colors[i]); pos.push(m.positions[i * 3], m.positions[i * 3 + 1], m.positions[i * 3 + 2]); }
    idx.push(to[i]);
  }
  return { positions: new Float32Array(pos), indices: new Uint32Array(idx), colors: new Uint8Array(col) };
}

function inspect(field: Field, P: Float32Array, N: Float32Array, I: Uint32Array, lo: Vec3, hi: Vec3): PrintReport {
  const nv = P.length / 3;
  const { vols } = shells(P, I);
  let area = 0, over = 0, base = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const A = sqrt(nx * nx + ny * ny + nz * nz) / 2;
    area += A;
    const y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3;
    if (A > 0 && ny / (2 * A) < -0.7072) {
      if (y < lo[1] + 0.45) base += A * (-ny / (2 * A));
      else over += A;
    }
  }
  // Walk inward from a spread of surface points to find the thinnest wall.
  const walls: number[] = [];
  const step = max(1, Math.floor(nv / 700));
  for (let i = 0; i < nv; i += step) {
    const o = i * 3;
    let s = 0.15;
    for (; s < 6; s += 0.15) if (field.eval(P[o] - N[o] * s, P[o + 1] - N[o + 1] * s, P[o + 2] - N[o + 2] * s) > 0) break;
    walls.push(s);
  }
  walls.sort((a, b) => a - b);
  const open = openEdges(I, nv);
  return {
    watertight: open === 0 && I.length > 0,
    openEdges: open,
    solids: vols.size,
    volumeMm3: signedVolume(P, I),
    areaMm2: area,
    size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]],
    baseAreaMm2: base,
    overhangPct: area ? (over / area) * 100 : 0,
    thinnestMm: walls[Math.floor(walls.length * 0.02)] ?? 0,
    triangles: I.length / 3,
  };
}

/** Highest solid point on the vertical through (x, z). */
function topOf(field: Field, x: number, z: number): number {
  for (let y = field.max[1]; y > field.min[1]; y -= 0.4) if (field.eval(x, y, z) < 0) return y;
  return field.max[1];
}

/** Recipe-level stretch and twist. */
function warp(f: Field, { stretch = [1, 1, 1], twist = 0 }: Recipe): Field {
  const [a, b, c] = stretch, m = min(a, b, c);
  if (a === 1 && b === 1 && c === 1 && !twist) return f;
  const k = ((twist / 10) * Math.PI) / 180;
  const reach = twist ? max(hypot(f.min[0], f.min[2]), hypot(f.max[0], f.max[2]), hypot(f.min[0], f.max[2]), hypot(f.max[0], f.min[2])) : 0;
  const ease = 1 / sqrt(1 + (k * reach * 0.6) ** 2);
  const out: Field = {
    ...f,
    min: twist ? [-reach * a, f.min[1] * b, -reach * c] : [f.min[0] * a, f.min[1] * b, f.min[2] * c],
    use: f.use,
    // A twist bends the ball out of shape, so twisted pieces always check every part.
    focus: twist ? undefined : (x, y, z, r) => f.focus?.(x / a, y / b, z / c, r / m),
    max: twist ? [reach * a, f.max[1] * b, reach * c] : [f.max[0] * a, f.max[1] * b, f.max[2] * c],
    slack: f.slack * (twist ? 1.3 : 1),
    eval(x, y, z) {
      x /= a; y /= b; z /= c;
      if (k) { const q = k * y, cs = Math.cos(q), sn = Math.sin(q); [x, z] = [x * cs - z * sn, x * sn + z * cs]; }
      const d = f.eval(x, y, z) * m * ease;
      out.color = f.color;
      return d;
    },
  };
  return out;
}

export const LOOP = { R: 2.7, r: 1.05 };

/** The scale that makes a piece `mm` tall. The loop is always the same size, so this is not a plain ratio. */
export function scaleFor(mm: number, m: Pick<MeshData, 'min' | 'max' | 'hook'>, loop: boolean): number {
  const whole = mm / (m.max[1] - m.min[1]);
  if (!loop) return whole;
  const at = m.hook[1] - LOOP.R * 1.55, over = LOOP.R * 1.75 + LOOP.r, byLoop = (mm - over) / (at - m.min[1]);
  return m.max[1] > at + over + 0.3 ? Math.min(whole, byLoop) : byLoop;
}

/** Adds loop, flat base, hollowing and scale on top of a compiled recipe. */
function dress(recipe: Recipe, glyphs: GlyphMap, o: BuildOptions): { field: Field; hook: Vec3; hollow: boolean } {
  const core = warp(compile(recipe, glyphs), recipe);
  const s = o.scale ?? 1;
  const at: Vec3 = recipe.loop ? (recipe.loop.map((v, i) => v * (recipe.stretch?.[i] ?? 1)) as Vec3) : [0, topOf(core, 0, 0), 0];
  const hook: Vec3 = [at[0], at[1] + (LOOP.R * 1.55) / s, at[2]];
  const wantLoop = o.loop !== false && recipe.loop !== false;
  const lo = core.min.map((v) => v * s) as Vec3, hi = core.max.map((v) => v * s) as Vec3;
  const loopColor = core.palette.includes('trim') ? core.palette.indexOf('trim') : core.palette.push('trim') - 1;
  const cy = at[1] * s + LOOP.R * 0.75;
  if (wantLoop) {
    hi[1] = max(hi[1], cy + LOOP.R + LOOP.r + 1);
    lo[0] = min(lo[0], at[0] * s - LOOP.R - LOOP.r - 1);
    hi[0] = max(hi[0], at[0] * s + LOOP.R + LOOP.r + 1);
    lo[2] = min(lo[2], at[2] * s - LOOP.r - 1);
    hi[2] = max(hi[2], at[2] * s + LOOP.r + 1);
  }

  const solid = (x: number, y: number, z: number) => core.eval(x / s, y / s, z / s) * s;

  let bottom = -Infinity;
  if (o.flatBase) {
    // Raise a cutting plane until its cross-section is big enough to stand on.
    let y0 = lo[1];
    const probe = 40;
    const section = (y: number) => {
      let n = 0;
      const dx = (hi[0] - lo[0]) / probe, dz = (hi[2] - lo[2]) / probe;
      for (let i = 0; i < probe; i++) for (let j = 0; j < probe; j++) if (solid(lo[0] + (i + 0.5) * dx, y, lo[2] + (j + 0.5) * dz) < 0) n++;
      return n * dx * dz;
    };
    const height = hi[1] - lo[1];
    while (y0 < lo[1] + height * 0.3 && section(y0) <= 0) y0 += 0.3;
    const foot = y0;
    const want = max(45, 0.05 * height * height);
    while (y0 < foot + height * 0.09 && section(y0) < want) y0 += 0.3;
    bottom = y0;
  }

  const wall = o.wall ?? 1.6;
  // The roomiest spot inside is where the light goes. It is wired through a hole in the back,
  // because a hole underneath would cut straight through tassels and feet.
  let deep = 0, dy = 0, dz = 0;
  if (o.hollow) for (let y = lo[1]; y < hi[1]; y += 1) for (let z = lo[2]; z < hi[2]; z += 1) { const d = solid(0, y, z); if (d < deep) { deep = d; dy = y; dz = z; } }
  const hollow = deep < -(wall + 3);
  const field: Field = {
    color: 0,
    palette: core.palette,
    min: lo,
    max: hi,
    slack: core.slack,
    use: core.use,
    focus: core.focus && ((x, y, z, r) => core.focus!(x / s, y / s, z / s, r / s)),
    eval(x, y, z) {
      let d = solid(x, y, z);
      field.color = core.color;
      if (hollow) {
        d = max(d, -(d + wall));
        // 7 mm is wide enough for a fairy light.
        d = max(d, -max(hypot(x, y - dy) - 3.5, z - dz));
      }
      if (d < bottom - y) d = bottom - y;
      if (wantLoop) {
        const l = hypot(hypot(x - at[0] * s, y - cy) - LOOP.R, z - at[2] * s) - LOOP.r;
        if (l < d) { d = l; field.color = loopColor; }
      }
      return d;
    },
  };
  return { field, hook, hollow };
}

export function buildMesh(recipe: Recipe, glyphs: GlyphMap, o: BuildOptions): MeshData {
  const { field, hook, hollow } = dress(recipe, glyphs, o);
  const { zoom, ...raw } = polygonise(field, o.voxel), { positions: P, indices: I, colors } = sweep(raw, hollow || !!o.flatBase);
  const N = new Float32Array(P.length);
  const lo: Vec3 = [Infinity, Infinity, Infinity], hi: Vec3 = [-Infinity, -Infinity, -Infinity];
  const e = o.voxel * 0.45;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    zoom(x, y, z);
    const a = field.eval(x + e, y - e, z - e), b = field.eval(x - e, y - e, z + e);
    const c = field.eval(x - e, y + e, z - e), d = field.eval(x + e, y + e, z + e);
    let nx = a - b - c + d, ny = -a - b + c + d, nz = -a + b - c + d;
    const l = hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    N[i] = nx; N[i + 1] = ny; N[i + 2] = nz;
    for (let k = 0; k < 3; k++) {
      if (P[i + k] < lo[k]) lo[k] = P[i + k];
      if (P[i + k] > hi[k]) hi[k] = P[i + k];
    }
  }
  field.use?.();
  const triColors = new Uint8Array(I.length / 3);
  for (let t = 0; t < triColors.length; t++) {
    const a = colors[I[t * 3]], b = colors[I[t * 3 + 1]], c = colors[I[t * 3 + 2]];
    triColors[t] = b === c ? b : a;
  }
  const mesh: MeshData = { positions: P, normals: N, indices: I, colors, triColors, palette: field.palette, hook, hollow, min: lo, max: hi };
  if (o.analyze) mesh.report = inspect(field, P, N, I, lo, hi);
  return mesh;
}
