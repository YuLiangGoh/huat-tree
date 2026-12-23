/** Fireworks, firecracker strings, red paper on the ground, and smoke. */
import * as THREE from 'three';
import { FONT, loadGlyphs } from '../sdf/glyph';
import { rng } from './rng';

const FLOOR = -0.4;

/** GPU fireworks: each spark is launched once and the shader flies it. */
export class Fireworks {
  static MAX = 16000;
  readonly points: THREE.Points;
  private i = 0;
  private a: Record<'aO' | 'aV' | 'aC', THREE.BufferAttribute> & { aT: THREE.BufferAttribute };
  private time = { value: 0 };
  private later: { at: number; f: () => void }[] = [];
  onBurst?: (color: THREE.Color, x: number, power: number) => void;
  onLaunch?: () => void;

  constructor() {
    const n = Fireworks.MAX, g = new THREE.BufferGeometry();
    const at = (k: number) => new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage);
    this.a = { aO: at(3), aV: at(3), aC: at(3), aT: at(4) }; // aT: birth, life, drag, size
    for (const [k, v] of Object.entries(this.a)) g.setAttribute(k, v);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uT: this.time, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aO, aV, aC; attribute vec4 aT; uniform float uT, uPx; varying vec4 vC;
        void main(){ float t = uT - aT.x, l = t / aT.y; float k = aT.z;
          vec3 p = aO + aV * (1. - exp(-k * t)) / k; p.y -= .55 * min(t * t, 2. * t) * smoothstep(0., 1.6, t) * aT.w * 5. * step(aT.y, 3.2);
          // Letters live longer: they fade in, hold, then go.
          float hold = step(3.2, aT.y), fade = mix(pow(max(1. - l, 0.), 1.35), (1. - smoothstep(.62, 1., l)) * smoothstep(0., .3, t), hold);
          float a = step(0., t) * step(l, 1.) * fade * step(.0001, aT.y);
          float tw = .7 + .3 * sin(uT * 38. + aO.x * 91. + aV.y * 57.) * smoothstep(.45, .8, l);
          vC = vec4(mix(vec3(1.25, 1.1, .85), aC, smoothstep(0., .12, l)) * 2.1, a * tw);
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = a > .004 ? aT.w * uPx * (1870. / -mv.z) * (.55 + .45 * a) : 0.; }`,
      fragmentShader: `varying vec4 vC; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .06, d); gl_FragColor = vec4(vC.rgb, vC.a * a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }));
    this.points.frustumCulled = false;
  }
  setPixelRatio(h: number) { (this.points.material as THREE.ShaderMaterial).uniforms.uPx.value = h / 900; }

  private spark(o: THREE.Vector3, v: THREE.Vector3, c: THREE.Color, life: number, drag: number, size: number, delay = 0) {
    const i = this.i++ % Fireworks.MAX, { aO, aV, aC, aT } = this.a;
    aO.setXYZ(i, o.x, o.y, o.z); aV.setXYZ(i, v.x, v.y, v.z); aC.setXYZ(i, c.r, c.g, c.b); aT.setXYZW(i, this.time.value + delay, life, drag, size);
  }
  private flush() { for (const k of Object.values(this.a)) k.needsUpdate = true; }
  private after(s: number, f: () => void) { this.later.push({ at: this.time.value + s, f }); }

  private rocket(x: number, y: number, z: number, c: THREE.Color, then: () => void) {
    const from = new THREE.Vector3(x + (Math.random() - 0.5) * 3, -4, z), T = 0.95;
    for (let k = 0; k < 46; k++) { const u = k / 46, p = from.clone().lerp(new THREE.Vector3(x, y, z), 1 - (1 - u) ** 2); this.spark(p, new THREE.Vector3((Math.random() - 0.5) * 0.5, -0.6, 0), new THREE.Color('#ffcf7a'), 0.55, 2, 0.13, u * T); }
    this.flush(); this.onLaunch?.();
    this.after(T, () => { then(); this.flush(); this.onBurst?.(c, x, 1); });
  }

  peony(x: number, y: number, z = -22, hue?: string) {
    const pal = ['#ff3b2f', '#ffb627', '#ff6fa3', '#5ee0a0', '#7fb6ff', '#ffe28a'], c = new THREE.Color(hue ?? pal[Math.floor(Math.random() * pal.length)]), c2 = new THREE.Color(pal[Math.floor(Math.random() * pal.length)]);
    this.rocket(x, y, z, c, () => {
      const o = new THREE.Vector3(x, y, z), n = 230, sp = 6.4 + Math.random() * 2.4;
      for (let i = 0; i < n; i++) {
        const u = 1 - (2 * (i + 0.5)) / n, a = i * 2.399963, q = Math.sqrt(1 - u * u), s = sp * (0.92 + Math.random() * 0.16);
        const d = new THREE.Vector3(Math.cos(a) * q, u, Math.sin(a) * q);
        this.spark(o, d.clone().multiplyScalar(s), c, 1.7 + Math.random() * 0.7, 1.7, 0.2);
        if (i % 2 === 0) this.spark(o, d.multiplyScalar(s * 0.5), c2, 1.4 + Math.random() * 0.5, 1.7, 0.16);
      }
    });
  }

  /** A burst that opens into the shape of a character. */
  async glyph(ch: string, x: number, y: number, z = -22, height = 7.6, hue = '#ffc94d', life = 2.5) {
    await loadGlyphs(ch);
    const S = 96, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d', { willReadFrequently: true })!; g.font = FONT.brush(84); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(ch, S / 2, S / 2 + 4);
    const px = g.getImageData(0, 0, S, S).data, pts: [number, number][] = [];
    for (let i = 0; i < S * S; i++) if (px[i * 4 + 3] > 128) pts.push([(i % S) / S - 0.5, 0.5 - Math.floor(i / S) / S]);
    const c = new THREE.Color(hue), hot = new THREE.Color('#ff5a36');
    this.rocket(x, y, z, c, () => {
      const o = new THREE.Vector3(x, y, z), k = 2.6, small = Math.min(1, height / 6.5), n = Math.min(Math.round(1500 * small), pts.length);
      for (let i = 0; i < n; i++) {
        const p = pts[Math.floor((i / n) * pts.length)];
        const v = new THREE.Vector3((p[0] + (Math.random() - 0.5) * 0.008) * height, (p[1] + (Math.random() - 0.5) * 0.008) * height, (Math.random() - 0.5) * 0.3).multiplyScalar(k);
        this.spark(o, v, Math.random() < 0.18 ? hot : c, life + Math.random() * 0.9, k, 0.2 * (0.35 + 0.65 * small));
      }
      for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28; this.spark(o, new THREE.Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar((13 + Math.random() * 3) * small), hot, 1.1, 2.4, 0.14); }
    });
  }

  update(dt: number) {
    this.time.value += dt;
    const due = this.later.filter((l) => l.at <= this.time.value);
    if (due.length) { this.later = this.later.filter((l) => l.at > this.time.value); due.forEach((l) => l.f()); }
  }
}

/** Two long strings of firecrackers that burn from the bottom up and leave the ground red. */
export class Crackers {
  readonly group = new THREE.Group();
  static ROWS = 46;
  private body: THREE.InstancedMesh;
  private caps: THREE.InstancedMesh;
  private flashes: THREE.Points;
  private paper: THREE.InstancedMesh;
  private smoke: THREE.Points;
  private home: { p: THREE.Vector3; q: THREE.Quaternion; row: number; gone: boolean }[] = [];
  private bits: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; s: number; rest: boolean }[] = [];
  private nextBit = 0;
  private puff = 0;
  private flash = 0;
  private clock = 0;
  private state: 'off' | 'drop' | 'burn' = 'off';
  private start = 0;
  private popped = 0;
  private dirty = false;
  onPop?: (p: THREE.Vector3) => void;
  onDone?: () => void;
  static BITS = 3600;

  constructor() {
    const r = rng(8), xs = [-5.05, 5.05], n = xs.length * Crackers.ROWS * 5;
    const red = new THREE.MeshPhysicalMaterial({ color: '#c9151e', roughness: 0.55, clearcoat: 0.3 });
    this.body = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.078, 0.078, 0.36, 10), red, n);
    this.caps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.083, 0.083, 0.05, 10), new THREE.MeshStandardMaterial({ color: '#f0bb45', metalness: 0.6, roughness: 0.35 }), n);
    this.body.castShadow = true;
    for (const x of xs) for (let j = 0; j < Crackers.ROWS; j++) for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + j * 0.62, y = 11.6 - j * 0.245;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0.42 + (r() - 0.5) * 0.2));
      this.home.push({ p: new THREE.Vector3(x + Math.cos(a) * 0.16, y, -5.1 + Math.sin(a) * 0.16), q, row: j, gone: true });
    }
    const pts = (count: number, vs: string, fs: string, blending: THREE.Blending) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(count * 2).fill(-99), 2).setUsage(THREE.DynamicDrawUsage));
      const p = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uPx: { value: 1 } }, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending }));
      p.frustumCulled = false;
      return p;
    };
    this.flashes = pts(256, `attribute vec2 aT; uniform float uT, uPx; varying float a; void main(){ float l = (uT - aT.x) / .11; a = step(0., l) * max(1. - l, 0.); vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = a * uPx * aT.y * (1500. / -mv.z); }`,
      `varying float a; void main(){ vec2 q = gl_PointCoord - .5; float d = length(q); float star = max(0., 1. - abs(q.x * q.y) * 260.) * smoothstep(.5, 0., d); float v = smoothstep(.22, 0., d) + star * .8; gl_FragColor = vec4(vec3(3.4, 2.1, .9) * v, v * a); }`, THREE.AdditiveBlending);
    this.smoke = pts(220, `attribute vec2 aT; uniform float uT, uPx; varying float a; varying float s; void main(){ float t = uT - aT.x, l = t / 4.2; a = step(0., l) * step(l, 1.) * smoothstep(0., .12, l) * (1. - l); s = aT.y; vec3 p = position + vec3(.35 * sin(t + s * 9.), .55 * t, .3 * t); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = a > 0. ? uPx * (1100. + 2100. * l) / -mv.z : 0.; }`,
      `varying float a; varying float s; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.62, .57, .55), smoothstep(.5, 0., d) * a * .13); }`, THREE.NormalBlending);
    const sq = new THREE.PlaneGeometry(0.11, 0.075, 2, 1), sp = sq.attributes.position;
    for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.abs(sp.getX(i)) * 0.35);
    sq.computeVertexNormals();
    this.paper = new THREE.InstancedMesh(sq, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.75, emissive: '#5a0508', emissiveIntensity: 0.35 }), Crackers.BITS);
    this.paper.receiveShadow = true; this.paper.frustumCulled = false;
    const c = new THREE.Color();
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < Crackers.BITS; i++) {
      this.paper.setMatrixAt(i, zero);
      this.paper.setColorAt(i, r() < 0.09 ? c.set('#f0c064') : c.setHSL(0.985 + r() * 0.02, 0.82, 0.32 + r() * 0.16));
      this.bits.push({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), s: 1, rest: true });
    }
    this.body.visible = this.caps.visible = false;
    this.group.add(this.body, this.caps, this.paper, this.flashes, this.smoke);
  }
  setPixelRatio(h: number) { for (const p of [this.flashes, this.smoke]) (p.material as THREE.ShaderMaterial).uniforms.uPx.value = h / 900; }
  get busy() { return this.state !== 'off'; }

  light() {
    if (this.busy) return;
    this.state = 'drop'; this.start = this.clock; this.popped = 0;
    this.home.forEach((h) => (h.gone = false));
    this.body.visible = this.caps.visible = true;
  }
  sweep() {
    const z = new THREE.Matrix4().makeScale(0, 0, 0);
    this.bits.forEach((b, i) => { b.p.y = -99; b.rest = true; this.paper.setMatrixAt(i, z); });
    this.paper.instanceMatrix.needsUpdate = true;
  }
  /** Red paper thrown from a point; also used for the small surprises. */
  confetti(from: THREE.Vector3, n: number, power = 1) {
    for (let i = 0; i < n; i++) {
      const b = this.bits[this.nextBit++ % Crackers.BITS], a = Math.random() * 6.283, u = Math.random();
      b.p.copy(from); b.v.set(Math.cos(a) * (1 + 3.6 * u), 1.4 + Math.random() * 3.4, Math.sin(a) * (1 + 3.6 * u) + 1.1).multiplyScalar(power);
      b.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); b.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 10 - 5); b.s = 0.7 + Math.random() * 1.2; b.rest = false;
    }
  }
  private pop(h: (typeof this.home)[number], y: number) {
    h.gone = true;
    const p = new THREE.Vector3(h.p.x, y, h.p.z);
    const f = this.flashes.geometry.attributes, i = this.flash++ % 256;
    (f.position as THREE.BufferAttribute).setXYZ(i, p.x + (Math.random() - 0.5) * 0.4, p.y, p.z + 0.2); (f.aT as THREE.BufferAttribute).setXY(i, this.clock, 0.6 + Math.random() * 0.9); f.position.needsUpdate = f.aT.needsUpdate = true;
    if (this.popped % 3 === 0) { const s = this.smoke.geometry.attributes, k = this.puff++ % 220; (s.position as THREE.BufferAttribute).setXYZ(k, p.x, p.y, p.z); (s.aT as THREE.BufferAttribute).setXY(k, this.clock, Math.random()); s.position.needsUpdate = s.aT.needsUpdate = true; }
    this.confetti(p, 7);
    this.popped++;
    this.onPop?.(p);
  }

  update(dt: number) {
    this.clock += dt;
    for (const p of [this.flashes, this.smoke]) (p.material as THREE.ShaderMaterial).uniforms.uT.value = this.clock;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), nil = new THREE.Vector3(0, 0, 0);
    if (this.state !== 'off') {
      const t = this.clock - this.start, DROP = 0.9, BURN = 7.2;
      const fall = this.state === 'drop' ? (1 - Math.min(1, t / DROP)) ** 2 * 13 : 0;
      if (this.state === 'drop' && t > DROP + 0.35) { this.state = 'burn'; this.start = this.clock; }
      const u = this.state === 'burn' ? Math.min(1, t / BURN) : 0, line = Crackers.ROWS * (1 - u * 1.03);
      let left = 0;
      const jolt = this.state === 'burn' ? 1 : 0;
      this.home.forEach((h, i) => {
        const sw = Math.sin(this.clock * 9 + h.row * 0.35) * 0.05 * jolt * (h.row / Crackers.ROWS), y = h.p.y + fall;
        if (!h.gone && this.state === 'burn' && h.row > line + Math.random() * 1.6) this.pop(h, y);
        if (!h.gone) left++;
        const p = new THREE.Vector3(h.p.x + sw, y, h.p.z), s = h.gone ? nil : one;
        this.body.setMatrixAt(i, m.compose(p, h.q, s));
        this.caps.setMatrixAt(i, m.compose(p.add(new THREE.Vector3(0, 0.17, 0).applyQuaternion(h.q)), h.q, s));
      });
      this.body.instanceMatrix.needsUpdate = this.caps.instanceMatrix.needsUpdate = true;
      if (!left) { this.state = 'off'; this.body.visible = this.caps.visible = false; this.onDone?.(); }
    }
    for (let i = 0; i < this.bits.length; i++) {
      const b = this.bits[i];
      if (b.rest) continue;
      b.v.y -= 6.5 * dt; const drag = Math.exp(-2.1 * dt); b.v.multiplyScalar(drag);
      b.v.x += Math.sin(this.clock * 5 + i) * 0.9 * dt; b.p.addScaledVector(b.v, dt);
      b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; b.r.z += b.w.z * dt;
      if (b.p.z < -6.4) { b.p.z = -6.4; b.v.z = Math.abs(b.v.z) * 0.3; }
      if (b.p.y < FLOOR) { b.p.y = FLOOR + 0.012 + (i % 17) * 0.0016; b.r.x = -Math.PI / 2 + (Math.random() - 0.5) * 0.35; b.r.y = (Math.random() - 0.5) * 0.35; b.rest = true; }
      this.paper.setMatrixAt(i, m.compose(b.p, q.setFromEuler(b.r), new THREE.Vector3(b.s, b.s, b.s)));
      this.dirty = true;
    }
    if (this.dirty) { this.paper.instanceMatrix.needsUpdate = true; this.dirty = false; }
  }
}
