/**
 * Three trees, grown in code: kumquat, peach blossom and pussy willow.
 * Everything stands 10 world units tall; `heightCm` decides how big a leaf,
 * a fruit or an ornament looks next to it.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GOLDEN, lerp, rng, smooth } from './rng';

export type Species = 'kumquat' | 'peach' | 'willow';
export const TREE_H = 10;

export interface Anchor { pos: THREE.Vector3; out: number }
export interface Tree {
  group: THREE.Group;
  /** Rough outline of the canopy: t runs 0 (bottom) to 1 (top). */
  radius(t: number): number;
  y(t: number): number;
  t(y: number): number;
  /** Where a string would tie on near this height and angle. */
  anchor(t: number, theta: number, taken?: THREE.Vector3[]): THREE.Vector3;
  top: THREE.Vector3;
  setLights(n: number, tint: LightTint): void;
  dispose(): void;
}
export type LightTint = 'warm' | 'red' | 'festive';

export const uniforms = { uTime: { value: 0 }, uGrow: { value: 1 }, uWind: { value: 1 }, uNight: { value: 0 } };

const TAU = Math.PI * 2;

/** Adds growth and wind to an instanced material (and to its shadow twin). */
function sway(m: THREE.Material, amount: number, extra?: (s: THREE.WebGLProgramParametersWithUniforms) => void) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 aSeed; uniform float uTime, uGrow, uWind;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float grown = smoothstep(0., .16, uGrow * 1.18 - aSeed.x);
        transformed *= grown * (1. + .25 * sin(grown * 3.14159));
        { float g = sin(uTime * 1.1 + aSeed.y * 6.28 + aSeed.x * 5.) + .5 * sin(uTime * 2.7 + aSeed.y * 17.);
          float a = g * ${amount.toFixed(3)} * uWind; float c = cos(a), n = sin(a);
          transformed.xz = mat2(c, -n, n, c) * transformed.xz; transformed.y += a * transformed.x * .6; }`);
    extra?.(s);
  };
  m.customProgramCacheKey = () => `sway${amount}${extra ? extra.toString().length : 0}`;
  return m;
}

interface Placed { m: THREE.Matrix4; c?: THREE.Color; t: number }
function instances(geo: THREE.BufferGeometry, mat: THREE.Material, list: Placed[], swayAmount: number, shadows = true) {
  const g = geo.clone();
  const mesh = new THREE.InstancedMesh(g, mat, list.length);
  const seeds = new Float32Array(list.length * 2);
  const r = rng(list.length);
  list.forEach((p, i) => {
    mesh.setMatrixAt(i, p.m);
    if (p.c) mesh.setColorAt(i, p.c);
    seeds[i * 2] = p.t; seeds[i * 2 + 1] = r();
  });
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 2));
  mesh.frustumCulled = false;
  if (shadows) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.customDepthMaterial = sway(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), swayAmount) as THREE.MeshDepthMaterial;
  }
  return mesh;
}

function paint(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => THREE.Color) {
  const p = g.attributes.position, out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) f(p.getX(i), p.getY(i), p.getZ(i)).toArray(out, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}

/** A folded, slightly drooping leaf, unit length along +Z. */
function leafGeometry(width = 0.46, droop = 0.22, fold = 0.2, seg = 5) {
  const pos: number[] = [], idx: number[] = [], nor: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, w = width * 0.5 * Math.sin(Math.PI * Math.pow(t, 0.86)) ** 0.62 + (i === 0 ? 0.02 : 0), y = -droop * t * t;
    for (const s of [-1, 0, 1]) {
      pos.push(s * w, y + (s ? fold * w : 0), t);
      nor.push(-s * 0.35, 1, droop * t);
    }
  }
  for (let i = 0; i < seg; i++) for (const k of [0, 1]) { const a = i * 3 + k; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3).clone());
  g.setIndex(idx);
  g.normalizeNormals();
  return g;
}

/** Five cupped petals round a gold centre; unit radius, facing +Z. */
function blossomGeometry(petal: string, heart: string) {
  const parts: THREE.BufferGeometry[] = [];
  const edge = new THREE.Color(petal), mid = new THREE.Color(heart);
  for (let i = 0; i < 5; i++) {
    const g = new THREE.SphereGeometry(0.5, 7, 5, 0, TAU, 0, Math.PI);
    g.scale(0.92, 1, 0.16);
    g.translate(0, 0.56, 0);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const r = Math.hypot(p.getX(k), p.getY(k)); p.setZ(k, p.getZ(k) + r * r * 0.34); }
    g.rotateZ((i / 5) * TAU);
    g.computeVertexNormals();
    parts.push(paint(g, (x, y) => mid.clone().lerp(edge, smooth(0.1, 0.62, Math.hypot(x, y)))));
  }
  const gold = new THREE.Color('#f3c04b');
  const c = new THREE.SphereGeometry(0.15, 6, 4); c.translate(0, 0, 0.12);
  parts.push(paint(c, () => gold));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.2, s = new THREE.SphereGeometry(0.055, 4, 3);
    s.translate(Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0.3);
    parts.push(paint(s, () => gold));
  }
  return mergeGeometries(parts)!;
}

/** Tapered tube through points. */
function limb(points: THREE.Vector3[], radii: number[], sides = 7) {
  const curve = new THREE.CatmullRomCurve3(points);
  const n = Math.max(3, points.length * 3), frames = curve.computeFrenetFrames(n);
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, c = curve.getPoint(u), f = u * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(f)), r = lerp(radii[k], radii[k + 1], f - k);
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * TAU, knob = 1 + 0.12 * Math.sin(a * 3 + i * 1.7) * Math.sin(i * 0.9);
      const v = frames.normals[i].clone().multiplyScalar(Math.cos(a) * r * knob).addScaledVector(frames.binormals[i], Math.sin(a) * r * knob).add(c);
      pos.push(v.x, v.y, v.z);
      if (i < n && s < sides) { const q = i * (sides + 1) + s; idx.push(q, q + sides + 1, q + 1, q + 1, q + sides + 1, q + sides + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Blue-and-white glaze, drawn rather than photographed. */
function porcelainTexture(tall: boolean) {
  const W = 1536, H = tall ? 1024 : 512, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#f3f5f2'; g.fillRect(0, 0, W, H);
  const blue = (a = 1) => `rgba(26,62,148,${a})`;
  const band = (y: number, h: number) => {
    g.fillStyle = blue(); g.fillRect(0, y, W, 4); g.fillRect(0, y + h - 4, W, 4);
    // Key-fret border
    g.lineWidth = 4.5; g.strokeStyle = blue(0.92);
    const s = h - 16, n = Math.round(W / (s * 1.5)), step = W / n;
    for (let i = 0; i < n; i++) { const x = i * step + 5, t = y + 8, b = t + s; g.beginPath(); g.moveTo(x, b); g.lineTo(x, t); g.lineTo(x + s, t); g.lineTo(x + s, b - s * 0.25); g.lineTo(x + s * 0.36, b - s * 0.25); g.lineTo(x + s * 0.36, t + s * 0.38); g.lineTo(x + s * 0.68, t + s * 0.38); g.stroke(); }
  };
  band(18, 52); band(H - 76, 52);
  const r = rng(tall ? 9 : 4);
  const y0 = 90, y1 = H - 96;
  // Scrolling vine with lotus flowers
  const reps = 8;
  for (let row = 0; row < (tall ? 2 : 1); row++) {
    const mid = tall ? lerp(y0, y1, row ? 0.74 : 0.27) : (y0 + y1) / 2, amp = (tall ? (y1 - y0) / 2 : y1 - y0) * 0.27;
    g.lineWidth = 6; g.strokeStyle = blue(0.9); g.beginPath();
    for (let x = 0; x <= W; x += 6) { const y = mid + Math.sin((x / W) * TAU * reps / 2) * amp; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    for (let i = 0; i < reps; i++) {
      const x = ((i + 0.5) / reps) * W, up = i % 2 ? -1 : 1, y = mid + up * amp * 0.1;
      for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; g.fillStyle = blue(k % 2 ? 0.72 : 0.95); g.beginPath(); g.ellipse(x + Math.cos(a) * 30, y + Math.sin(a) * 30, 25, 12, a, 0, TAU); g.fill(); g.strokeStyle = 'rgba(243,245,242,.9)'; g.lineWidth = 2; g.stroke(); }
      g.fillStyle = '#f3f5f2'; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill(); g.fillStyle = blue(); g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill();
      for (let k = 0; k < 14; k++) {
        const lx = x + W / reps / 2 + (r() - 0.5) * W / reps * 0.95, ly = mid + (r() - 0.5) * amp * 3.1, a = r() * TAU;
        g.fillStyle = blue(0.45 + r() * 0.45); g.beginPath(); g.ellipse(lx, ly, 17 + r() * 9, 7, a, 0, TAU); g.fill();
        g.strokeStyle = blue(0.7); g.lineWidth = 3; g.beginPath(); g.arc(lx + 14, ly + 6, 9, a, a + 4); g.stroke();
      }
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

function pot(profile: [number, number][], tall: boolean) {
  const pts = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(48);
  const g = new THREE.LatheGeometry(pts, 72);
  const m = new THREE.MeshPhysicalMaterial({ map: porcelainTexture(tall), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 });
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = mesh.receiveShadow = true;
  const top = profile[profile.length - 1];
  const lip = new THREE.Mesh(new THREE.TorusGeometry(top[0], 0.055, 10, 72).rotateX(Math.PI / 2).translate(0, top[1], 0), new THREE.MeshPhysicalMaterial({ color: '#1f3f94', roughness: 0.25, clearcoat: 1 }));
  lip.castShadow = true;
  const soil = new THREE.Mesh(new THREE.CircleGeometry(top[0] * 0.98, 40).rotateX(-Math.PI / 2).translate(0, top[1] - 0.12, 0), new THREE.MeshStandardMaterial({ color: '#3a2618', roughness: 1 }));
  soil.receiveShadow = true;
  const grp = new THREE.Group();
  grp.add(mesh, lip, soil);
  return grp;
}

const Z = new THREE.Vector3(0, 0, 1);
/** Orients +Z along `dir`, spun by `roll`. */
function pose(pos: THREE.Vector3, dir: THREE.Vector3, roll: number, s: number | THREE.Vector3) {
  const q = new THREE.Quaternion().setFromUnitVectors(Z, dir.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(Z, roll));
  return new THREE.Matrix4().compose(pos, q, typeof s === 'number' ? new THREE.Vector3(s, s, s) : s);
}

function lightString(place: (i: number, n: number, r: () => number) => { p: THREE.Vector3; t: number }) {
  const MAX = 1888;
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec2 aSeed; uniform float uTime, uGrow, uNight; varying float vGlow;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float on = smoothstep(0., .1, uGrow * 1.15 - aSeed.x - .05);
        vGlow = (.62 + .38 * sin(uTime * (1.2 + aSeed.y * 1.7) + aSeed.y * 40.)) * on;
        transformed *= on * mix(.8, 1.1, uNight);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n uniform float uNight; varying float vGlow;')
      .replace('#include <opaque_fragment>', 'outgoingLight *= vGlow * mix(1.25, 3.4, uNight);\n#include <opaque_fragment>');
  };
  const g = new THREE.IcosahedronGeometry(1, 1);
  const seeds = new Float32Array(MAX * 2);
  const mesh = new THREE.InstancedMesh(g, mat, MAX);
  mesh.setColorAt(0, new THREE.Color());
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 2));
  mesh.frustumCulled = false;
  const tints: Record<LightTint, string[]> = { warm: ['#ffc46b', '#ffb552', '#ffd58c'], red: ['#ff4a32', '#ff6a3c', '#ffb552'], festive: ['#ffb552', '#ff4a32', '#ffd23f', '#53e08a', '#ff7bb0'] };
  const set = (n: number, tint: LightTint) => {
    const r = rng(88), m = new THREE.Matrix4(), c = new THREE.Color(), pal = tints[tint];
    mesh.count = Math.min(n, MAX);
    for (let i = 0; i < mesh.count; i++) {
      const { p, t } = place(i, mesh.count, r);
      mesh.setMatrixAt(i, m.makeScale(0.036, 0.036, 0.036).setPosition(p));
      mesh.setColorAt(i, c.set(pal[Math.floor(r() * pal.length)]));
      seeds[i * 2] = t; seeds[i * 2 + 1] = r();
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = g.attributes.aSeed.needsUpdate = true;
  };
  return { mesh, set };
}

function finish(group: THREE.Group, rest: Omit<Tree, 'group' | 'dispose' | 'setLights'>, lights: ReturnType<typeof lightString>): Tree {
  group.add(lights.mesh);
  return {
    group, ...rest, setLights: lights.set,
    dispose: () => group.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const x of [m.material].flat() as THREE.MeshStandardMaterial[]) { x?.map?.dispose(); x?.dispose(); }
    }),
  };
}

const BARK = () => new THREE.MeshStandardMaterial({ color: '#5a3d2b', roughness: 0.95 });

function kumquat(heightCm: number): Tree {
  const group = new THREE.Group(), r = rng(2027);
  const y0 = 2.55, y1 = 9.75;
  const y = (t: number) => lerp(y0, y1, t), tOf = (v: number) => (v - y0) / (y1 - y0);
  const radius = (t: number) => {
    if (t < 0 || t > 1) return 0.05;
    return 2.75 * Math.pow(1 - t, 0.82) * (0.55 + 0.45 * smooth(-0.02, 0.13, t)) + 0.04;
  };
  const lump = (t: number, a: number) => 1 + 0.07 * Math.sin(a * 5 + t * 21) + 0.05 * Math.sin(a * 3 - t * 34 + 1);
  group.add(pot([[0.85, 0], [0.98, 0.06], [1.02, 0.2], [1.32, 0.8], [1.56, 1.45], [1.6, 1.85], [1.52, 2.1]], false));
  const trunk = new THREE.Mesh(limb([new THREE.Vector3(0, 1.9, 0), new THREE.Vector3(0.08, 3, 0.04), new THREE.Vector3(-0.05, 5.5, 0), new THREE.Vector3(0, 9, 0)], [0.24, 0.19, 0.12, 0.04]), BARK());
  trunk.castShadow = true;
  group.add(trunk);

  // Leaves are 6 cm long in life; count follows the surface they have to cover.
  const leafLen = THREE.MathUtils.clamp(46 / heightCm, 0.34, 0.66);
  const count = Math.round(THREE.MathUtils.clamp(2150 / leafLen ** 2, 3800, 12000));
  const leaves: Placed[] = [], deep = new THREE.Color('#10331a'), mid = new THREE.Color('#2c6a2b'), young = new THREE.Color('#7fa83a');
  while (leaves.length < count) {
    const t = r() < 0.07 ? 0.8 + r() * 0.2 : 1 - Math.sqrt(1 - r() * 0.995);
    const a = r() * TAU, shell = 1 - Math.pow(r(), 2.2) * 0.5, R = radius(t) * lump(t, a) * shell;
    const p = new THREE.Vector3(Math.cos(a) * R, y(t) + (r() - 0.5) * 0.2, Math.sin(a) * R);
    const dir = new THREE.Vector3(Math.cos(a + (r() - 0.5) * 2), 0.15 + (r() - 0.35) * 1.1 + 1.6 * smooth(0.86, 1, t), Math.sin(a + (r() - 0.5) * 2));
    const c = deep.clone().lerp(mid, smooth(0.62, 1, shell) * (0.6 + r() * 0.4));
    if (r() < 0.13 && shell > 0.9) c.lerp(young, 0.35 + r() * 0.4);
    leaves.push({ m: pose(p, dir, (r() - 0.5) * 1.3, leafLen * (0.75 + r() * 0.45) * (1 - 0.45 * smooth(0.78, 1, t))), c, t });
  }
  const leafMat = sway(new THREE.MeshPhysicalMaterial({ roughness: 0.42, side: THREE.DoubleSide, clearcoat: 0.35, clearcoatRoughness: 0.35 }), 0.1);
  group.add(instances(leafGeometry(), leafMat, leaves, 0.1));

  // Kumquats: 3 cm across, more of them on a bigger tree.
  const fr = 12.5 / heightCm, fruit: Placed[] = [], n = Math.round(THREE.MathUtils.clamp(96 + heightCm * 0.75, 110, 330));
  for (let i = 0; i < n; i++) {
    const t = 0.02 + 0.93 * (1 - Math.sqrt(1 - (i + 0.5) / n)), a = i * GOLDEN + (r() - 0.5) * 0.7, R = radius(t) * lump(t, a) * (1.02 + r() * 0.07) + 0.05;
    const s = fr * (0.82 + r() * 0.36);
    fruit.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * R, y(t) + (r() - 0.5) * 0.25, Math.sin(a) * R), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 0.6 - 0.3, r() * 6, r() * 0.6 - 0.3)), new THREE.Vector3(s, s * 1.12, s)), c: new THREE.Color().setHSL(0.068 + r() * 0.03, 0.98, 0.47 + r() * 0.05), t });
  }
  const peel = sway(new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3, emissive: '#7a2600', emissiveIntensity: 0.16 }), 0.05);
  group.add(instances(new THREE.SphereGeometry(1, 16, 12), peel, fruit, 0.05));
  const calyx: Placed[] = fruit.map((f) => ({ m: f.m.clone().multiply(new THREE.Matrix4().makeScale(0.34, 0.12, 0.34).setPosition(0, 0.96, 0)), t: f.t }));
  group.add(instances(new THREE.OctahedronGeometry(1, 0), sway(new THREE.MeshStandardMaterial({ color: '#3d6b26', roughness: 0.8 }), 0.05), calyx, 0.05, false));

  const lights = lightString((i, n2, q) => {
    const u = (i + 0.5) / n2, t = 0.01 + 0.97 * (1 - Math.sqrt(1 - u)), turns = 9 + n2 / 90, a = u * turns * TAU + (q() - 0.5) * 0.25, R = radius(t) * lump(t, a) * (1.0 + q() * 0.06) + 0.03;
    return { p: new THREE.Vector3(Math.cos(a) * R, y(t) + (q() - 0.5) * 0.16, Math.sin(a) * R), t };
  });
  return finish(group, {
    radius, y, t: tOf, top: new THREE.Vector3(0, y1 + 0.02, 0),
    anchor: (t, a) => { const R = radius(t) * 0.94; return new THREE.Vector3(Math.sin(a) * R, y(t) + 0.12, Math.cos(a) * R); },
  }, lights);
}

/** Looks up the nearest real branch point for a height and angle. */
function branchAnchor(pts: THREE.Vector3[], y: (t: number) => number, radius: (t: number) => number) {
  return (t: number, a: number, taken: THREE.Vector3[] = []) => {
    const want = new THREE.Vector3(Math.sin(a) * radius(t), y(t), Math.cos(a) * radius(t));
    let best = pts[0], bd = Infinity;
    for (const p of pts) { let d = p.distanceToSquared(want); for (const q of taken) { const e = p.distanceToSquared(q); if (e < 1.1) d += (1.1 - e) * 9; } if (d < bd) { bd = d; best = p; } }
    return best.clone();
  };
}

function peach(heightCm: number): Tree {
  const group = new THREE.Group(), r = rng(618);
  group.add(pot([[0.95, 0], [1.05, 0.08], [1.12, 0.3], [1.35, 0.8], [1.42, 1.3], [1.36, 1.55]], false));
  const limbs: THREE.BufferGeometry[] = [], twigs: { p: THREE.Vector3; d: THREE.Vector3; r: number }[] = [], tips: THREE.Vector3[] = [];
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number) => {
    const pts = [from.clone()], radii = [rad], d = dir.clone(), steps = 4;
    for (let i = 1; i <= steps; i++) {
      d.x += (r() - 0.5) * 0.62; d.z += (r() - 0.5) * 0.62; d.y += (r() - 0.32) * 0.34; d.normalize();
      pts.push(pts[i - 1].clone().addScaledVector(d, len / steps)); radii.push(rad * lerp(1, 0.62, i / steps));
    }
    limbs.push(limb(pts, radii, depth < 2 ? 9 : 5));
    if (depth >= 2) for (let i = 1; i <= steps; i++) for (let k = 0; k < 2; k++) twigs.push({ p: pts[i - 1].clone().lerp(pts[i], r()), d: d.clone(), r: radii[i] });
    if (depth >= 2) tips.push(pts[2], pts[3], pts[4]);
    if (depth === 5) return;
    const kids = depth === 0 ? 5 : depth === 1 ? 4 : r() < 0.55 ? 3 : 2;
    for (let i = 0; i < kids; i++) {
      const a = (i / kids) * TAU + r() * 1.1 + depth, spread = depth === 0 ? 0.62 + r() * 0.3 : 0.6 + r() * 0.42;
      const side = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), nd = d.clone().multiplyScalar(1 - spread * 0.4).addScaledVector(side, spread).add(new THREE.Vector3(0, 0.3, 0)).normalize();
      const at = i < 2 || depth === 0 ? pts[steps] : pts[2 + Math.floor(r() * 2)];
      grow(at, nd, len * (0.66 + r() * 0.16), rad * 0.58, depth + 1);
    }
  };
  grow(new THREE.Vector3(0, 1.4, 0), new THREE.Vector3(0.12, 1, 0.05).normalize(), 1.35, 0.21, 0);
  // Fit the canopy into the 10-unit frame.
  const box = new THREE.Box3().setFromPoints(twigs.map((t) => t.p));
  const k = (9.6 - 1.4) / (box.max.y - 1.4), mx = (box.min.x + box.max.x) / 2, mz = (box.min.z + box.max.z) / 2, wide = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2, kx = Math.min(k, 3.75 / wide), rise = box.max.y - 1.4;
  // Lean the crown back over the pot, then scale it to fit.
  const fit = (v: THREE.Vector3) => { const u = Math.max(0, (v.y - 1.4) / rise) ** 0.7; const x = (v.x - mx * u) * kx, z = (v.z - mz * u) * kx; return v.set(x, 1.4 + (v.y - 1.4) * k * (1 - 0.017 * (x * x + z * z)), z); };
  const wood = mergeGeometries(limbs)!, wp = wood.attributes.position, tmp = new THREE.Vector3(); for (let i = 0; i < wp.count; i++) { fit(tmp.fromBufferAttribute(wp, i)); wp.setXYZ(i, tmp.x, tmp.y, tmp.z); } wood.computeVertexNormals();
  const barkMesh = new THREE.Mesh(wood, new THREE.MeshStandardMaterial({ color: '#46302a', roughness: 0.92 })); barkMesh.castShadow = barkMesh.receiveShadow = true;
  group.add(barkMesh);
  twigs.forEach((t) => fit(t.p)); const seen = new Set<THREE.Vector3>(); tips.forEach((t) => { if (!seen.has(t)) { seen.add(t); fit(t); } });
  const y0 = 3.4, y1 = 9.6, y = (t: number) => lerp(y0, y1, t), tOf = (v: number) => (v - y0) / (y1 - y0);
  const radius = (t: number) => 0.4 + 3.2 * Math.sin(Math.PI * THREE.MathUtils.clamp(t * 0.83 + 0.14, 0, 1)) ** 0.8;

  const size = THREE.MathUtils.clamp(15.5 / heightCm, 0.12, 0.25), blooms: Placed[] = [], buds: Placed[] = [], shoots: Placed[] = [];
  const want = Math.round(THREE.MathUtils.clamp(300 / size ** 1.4, 1800, 4200));
  for (let i = 0; i < want; i++) {
    const w = twigs[Math.floor(r() * twigs.length)];
    const out = new THREE.Vector3(r() - 0.5, r() * 0.8 - 0.2, r() - 0.5).addScaledVector(new THREE.Vector3(w.p.x, 0, w.p.z).normalize(), 0.42).normalize();
    const p = w.p.clone().addScaledVector(out, w.r * k + size * 0.5 + r() * 0.12), t = tOf(p.y), kind = r();
    if (kind < 0.76) blooms.push({ m: pose(p, out, r() * TAU, size * (0.75 + r() * 0.5)), c: new THREE.Color().setHSL(0.945 + r() * 0.03, 0.85, 0.82 + r() * 0.14), t });
    else if (kind < 0.92) buds.push({ m: pose(p, out, 0, new THREE.Vector3(size * 0.26, size * 0.26, size * 0.4)), c: new THREE.Color().setHSL(0.94, 0.75, 0.5 + r() * 0.15), t });
    else shoots.push({ m: pose(p, out, r() * TAU, size * 1.5), c: new THREE.Color('#8fae4a'), t });
  }
  group.add(instances(blossomGeometry('#ffc9d8', '#e0457c'), sway(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, sheen: 0.6, sheenColor: new THREE.Color('#ffd7e2'), side: THREE.DoubleSide, emissive: '#7a1f40', emissiveIntensity: 0.1 }), 0.12), blooms, 0.12));
  group.add(instances(new THREE.SphereGeometry(1, 8, 6), sway(new THREE.MeshStandardMaterial({ roughness: 0.6 }), 0.05), buds, 0.05));
  group.add(instances(leafGeometry(0.34), sway(new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), 0.12), shoots, 0.12));
  const lights = lightString((_, __, q) => { const w = twigs[Math.floor(q() * twigs.length)], p = w.p.clone().add(new THREE.Vector3(q() - 0.5, q() - 0.5, q() - 0.5).multiplyScalar(0.34)); return { p, t: tOf(p.y) }; });
  const crown = [...tips].sort((a, b) => b.y - Math.hypot(b.x, b.z) * 0.6 - (a.y - Math.hypot(a.x, a.z) * 0.6))[0];
  return finish(group, { radius, y, t: tOf, top: crown.clone(), anchor: branchAnchor(tips.filter((p) => Math.hypot(p.x, p.z) > 0.9), y, radius) }, lights);
}

function willow(heightCm: number): Tree {
  const group = new THREE.Group(), r = rng(88);
  group.add(pot([[0.7, 0], [0.8, 0.05], [0.86, 0.22], [1.12, 0.95], [1.2, 1.75], [0.98, 2.6], [0.66, 3.1], [0.62, 3.35], [0.78, 3.62]], true));
  const y0 = 4.1, y1 = 9.8, y = (t: number) => lerp(y0, y1, t), tOf = (v: number) => (v - y0) / (y1 - y0);
  const radius = (t: number) => 0.55 + 2.65 * Math.pow(Math.max(0, t), 1.05);
  const stems: THREE.BufferGeometry[] = [], catkins: Placed[] = [], husks: Placed[] = [], crown = new THREE.Vector3(0, 9.6, 0), ties: THREE.Vector3[] = [], line: THREE.Vector3[] = [];
  const n = 38, cs = THREE.MathUtils.clamp(13 / heightCm, 0.09, 0.2);
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, lean = Math.sqrt((i + 0.4) / n), top = 9.9 - lean * lean * 1.7 - r() * 0.7, R = lean * 3.1;
    const base = new THREE.Vector3(Math.cos(a) * 0.3 * lean, 2.9, Math.sin(a) * 0.3 * lean), tip = new THREE.Vector3(Math.cos(a) * R, top, Math.sin(a) * R);
    const bend = new THREE.Vector3((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5);
    const pts = [0, 0.33, 0.66, 1].map((u) => base.clone().lerp(tip, u).add(bend.clone().multiplyScalar(Math.sin(u * Math.PI))).add(new THREE.Vector3(0, Math.sin(u * Math.PI) * 0.55, 0)));
    if (i === 0) crown.copy(pts[3]);
    stems.push(limb(pts, [0.055, 0.045, 0.035, 0.018], 5));
    const curve = new THREE.CatmullRomCurve3(pts);
    const steps = Math.round(1.9 / cs);
    for (let j = 0; j < steps; j++) {
      const u = 0.2 + (0.8 * (j + r() * 0.5)) / steps, p = curve.getPoint(Math.min(u, 1)), tan = curve.getTangent(Math.min(u, 1)), q = j * 2.4 + i;
      const side = new THREE.Vector3(Math.cos(q), 0, Math.sin(q)).projectOnPlane(tan).normalize(), dir = side.clone().multiplyScalar(0.62).add(tan).normalize();
      const s = cs * (0.75 + r() * 0.5) * (1 - u * 0.25), t = tOf(p.y);
      line.push(p);
      catkins.push({ m: pose(p.clone().addScaledVector(dir, s * 1.15), dir, 0, new THREE.Vector3(s * 0.62, s * 0.62, s * 1.15)), c: new THREE.Color().setHSL(0.09, 0.12 + r() * 0.12, 0.82 + r() * 0.13), t });
      husks.push({ m: pose(p.clone().addScaledVector(dir, s * 0.35), dir, 0, new THREE.Vector3(s * 0.5, s * 0.5, s * 0.6)), c: new THREE.Color().setHSL(0.01 + r() * 0.03, 0.6, 0.27 + r() * 0.1), t });
      if (u > 0.42 && lean > 0.45) ties.push(p);
    }
  }
  const wood = new THREE.Mesh(mergeGeometries(stems)!, new THREE.MeshStandardMaterial({ color: '#6b3427', roughness: 0.75 })); wood.castShadow = true;
  group.add(wood);
  // Silver fur: bright at grazing angles, like the real buds.
  const fur = sway(new THREE.MeshPhysicalMaterial({ roughness: 0.9, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color('#ffffff') }), 0.04);
  group.add(instances(new THREE.SphereGeometry(1, 10, 8), fur, catkins, 0.04), instances(new THREE.SphereGeometry(1, 8, 6), sway(new THREE.MeshStandardMaterial({ roughness: 0.5 }), 0.04), husks, 0.04, false));
  // Red ribbon at the neck
  const silk = new THREE.MeshPhysicalMaterial({ color: '#c9151e', roughness: 0.4, sheen: 1, sheenColor: new THREE.Color('#ff8a70'), side: THREE.DoubleSide });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.72, 0.26, 40, 1, true).translate(0, 3.14, 0), silk); band.castShadow = true;
  group.add(band);
  for (const s of [-1, 1]) { const loop = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.09, 8, 24).scale(1.25, 0.72, 1.4).translate(s * 0.36, 3.2, 0.76), silk); loop.rotation.z = s * 0.1; loop.castShadow = true; const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.95, 1, 6).translate(s * 0.2, 2.72, 0.98), silk); tail.rotation.z = s * 0.12; tail.castShadow = true; group.add(loop, tail); }
  const lights = lightString((_, __, q) => { const p = line[Math.floor(q() * line.length)].clone().add(new THREE.Vector3(q() - 0.5, q() - 0.5, q() - 0.5).multiplyScalar(0.18)); return { p, t: tOf(p.y) }; });
  return finish(group, { radius, y, t: tOf, top: crown, anchor: branchAnchor(ties, y, radius) }, lights);
}

export function growTree(species: Species, heightCm: number): Tree {
  return { kumquat, peach, willow }[species](heightCm);
}
