/** Puts the courtyard, tree, ornaments and effects together and handles the camera. */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { DETAIL, touch } from '../device';
import { byId } from '../recipes';
import { mesh as buildMesh, meshing } from '../sdf/pool';
import type { MeshData, Recipe } from '../sdf/types';
import { recipeOf, type Hung, type TreeState } from '../state';
import { Sound } from './audio';
import { Bench } from './bench';
import { buildCourtyard, GATE } from './courtyard';
import { studio } from './env';
import { Crackers, Fireworks } from './fx';
import { Lion } from './lion';
import { finishMaterial, geometryOf, paintGeometry } from './materials';
import { lerp } from './rng';
import { growTree, uniforms, type LightTint, type Species, type Tree } from './tree';

interface Bauble {
  data: Hung;
  key: string;
  root: THREE.Group;
  swing: THREE.Group;
  holder: THREE.Group;
  string: THREE.Mesh;
  mesh?: MeshData;
  tie?: THREE.Vector3;
  tilt: THREE.Vector2;
  vel: THREE.Vector2;
  born: number;
  radius: number;
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const DAY = { sun: 2.5, sunC: '#ffeed6', hemi: 0.5, env: 0.46, exposure: 1.0 };
/** How much further back the camera stands for the fireworks. */
const WIDE = 1.75;
const NIGHT = { sun: 0.3, sunC: '#8fa6ff', hemi: 0.1, env: 0.27, exposure: 1.12 };

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly sound = new Sound();
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(27, 1, 0.5, 120);
  readonly crackers = new Crackers();
  readonly fireworks = new Fireworks();
  readonly lion = new Lion();
  readonly bench: Bench;
  private composer: EffectComposer;
  private pass: RenderPass;
  private bloom: UnrealBloomPass;
  private yard = buildCourtyard();
  private spin = new THREE.Group();
  private tree?: Tree;
  private treeKey = '';
  private baubles = new Map<string, Bauble>();
  private topper?: { id: string; g: THREE.Group };
  private sun = new THREE.DirectionalLight();
  private hemi = new THREE.HemisphereLight('#dfeaf5', '#a08a72', 1);
  private lamps: THREE.PointLight[] = [];
  private lanterns: THREE.Group[] = [];
  private envs: [THREE.Texture, THREE.Texture];
  private night = 0;
  private nightTo = 0;
  private yaw = 0;
  private yawV = 0;
  private yawTo: number | null = null;
  private lastYawV = 0;
  private pitch = 0.09;
  private pitchTo = 0.09;
  private zoom = 1;
  private zoomTo = 1;
  /** 0 frames the tree, 1 pulls back to show the sky over the roof. */
  private lift = 0;
  private liftTo = 0;
  private inset = { right: 0, bottom: 0 };
  private insetNow = { right: 0, bottom: 0 };
  private ring: THREE.Mesh;
  private selected: string | null = null;
  private heightCm = 90;
  private grow = 1;
  private shake = 0;
  private flash = 0;
  private clock = new THREE.Timer();
  private idle = 0;
  private state!: TreeState;
  private capturing = false;
  /** The whole stage in CSS pixels. The canvas is `crop` shorter: what the sheet covers is not drawn. */
  private w = 0;
  private h = 0;
  private crop = 0;
  private cropTo = 0;
  private resized = true;
  /** Phones draw at 60 frames a second while something is happening, and at 30 when only the wind is. */
  private busyUntil = 0;
  private drawn = 0;
  private frames = 0;
  private sharp = 1;
  private pace: number[] = [];
  private slowest = 0;
  private settled = !touch;
  /** Set while the stage is covered, so that nothing is drawn. */
  asleep = false;
  inspecting = false;

  onSelect: (id: string | null) => void = () => {};
  onMove: (id: string, t: number, a: number) => void = () => {};
  onNight: (night: boolean) => void = () => {};

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    const r = this.renderer;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping; r.localClippingEnabled = true;
    this.envs = [studio(r, this.scene, false), studio(r, this.scene, true)];
    this.scene.environment = this.envs[0];
    this.scene.fog = new THREE.Fog('#e9e2d6', 44, 120);
    this.bench = new Bench(this.envs[0]);

    const s = this.sun;
    s.castShadow = true; s.shadow.mapSize.setScalar(touch ? 1024 : 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.03; s.shadow.radius = touch ? 2.5 : 5;
    Object.assign(s.shadow.camera, { left: -13, right: 13, top: 14, bottom: -9, near: 4, far: 48 });
    s.position.set(-10, 17, 15); s.target.position.set(0, 4.5, -2);
    this.scene.add(s, s.target, this.hemi, this.yard.group, this.spin, this.crackers.group, this.fireworks.points, this.lion.group);

    const stone = new THREE.MeshStandardMaterial({ color: '#a9a69e', roughness: 0.7 });
    const plinth = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [2.55, 0], [2.55, -0.1], [2.42, -0.16], [2.42, -0.3], [2.62, -0.36], [2.62, -0.45]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 72), stone);
    plinth.castShadow = plinth.receiveShadow = true; this.spin.add(plinth);

    for (const x of [-1, 1]) {
      const l = new THREE.PointLight('#ff9a4d', 0, 26, 1.5); l.position.set(x * 5.5, 9.4, -2.6); this.lamps.push(l); this.scene.add(l);
      const g = new THREE.Group(); g.position.set(x * 5.55, 11.9, -3.6); this.lanterns.push(g); this.scene.add(g);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.25, 6).translate(0, 0.625, 0), new THREE.MeshStandardMaterial({ color: '#7a1015' })); g.add(cord);
      // A bamboo pole from the wall, which only the wide shot shows.
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 3.5, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8a5a2e', roughness: 0.6 })); pole.position.set(x * 5.55, 13.16, -5); this.scene.add(pole);
    }
    const front = new THREE.PointLight('#ffb066', 0, 24, 1.3); front.position.set(1.5, 7.5, 9); this.lamps.push(front); this.scene.add(front);

    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 72), new THREE.MeshBasicMaterial({ color: '#fff4d6', transparent: true, depthTest: false, toneMapped: false }));
    this.ring.renderOrder = 20; this.ring.visible = false; this.scene.add(this.ring);

    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(r, rt);
    this.pass = new RenderPass(this.scene, this.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.1, 0.55, 1);
    this.composer.addPass(this.pass); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());

    this.wire();
    this.crackers.onPop = (p) => { this.sound.crack(Math.sign(p.x) * 0.6); this.flash = Math.min(1, this.flash + 0.3); if (!reduced.matches) this.shake = Math.min(1, this.shake + 0.09); };
    this.fireworks.onLaunch = () => this.sound.whistle();
    this.fireworks.onBurst = (c, x) => { this.yard.flash.color.copy(c); this.yard.flash.intensity = 30; this.yard.flash.position.set(x * 0.5, 9, -3); this.sound.boom(x / 10); };
    this.lion.onBeat = (n) => { this.lion.beat = this.sound.drum(n); };
    void this.dressSet();
    new ResizeObserver(() => { this.resized = true; this.stir(1); }).observe(canvas.parentElement!);
    this.stir(6);
    r.shadowMap.autoUpdate = !touch;
    r.setAnimationLoop(() => this.tick());
  }

  private async dressSet() {
    const lantern = byId.get('lantern')!, lion = byId.get('lion')!;
    const [a, b] = await Promise.all([buildMesh(lantern, { voxel: DETAIL * 0.95 }, 1), buildMesh(lion, { voxel: DETAIL * 0.8, loop: false }, -1)]);
    const g = geometryOf(a); paintGeometry(g, a, lantern.colors, 'original', 'glow');
    for (const l of this.lanterns) { const m = new THREE.Mesh(g, finishMaterial('glow')); m.scale.setScalar(0.034); m.position.y = -a.hook[1] * 0.034; m.castShadow = true; l.add(m); }
    this.lion.dress(b, lion.colors);
  }

  // ---------- State ----------

  apply(s: TreeState, lights: number) {
    this.stir(3);
    const first = !this.state;
    this.state = s;
    const key = `${s.species}/${s.heightCm}`;
    if (key !== this.treeKey) { this.setTree(s.species, s.heightCm, first || !this.treeKey.startsWith(s.species)); this.treeKey = key; }
    this.tree!.setLights(lights, s.tint as LightTint);
    void this.yard.setCouplet(...s.couplet);
    this.nightTo = s.night ? 1 : 0;
    this.syncBaubles(s);
    this.syncTopper(s);
  }

  private setTree(species: Species, h: number, regrow: boolean) {
    if (this.tree) { this.spin.remove(this.tree.group); this.tree.dispose(); }
    this.tree = growTree(species, h);
    this.heightCm = h;
    this.spin.add(this.tree.group);
    if (regrow) this.regrow();
    for (const b of this.baubles.values()) b.tie = undefined;
    for (const b of this.baubles.values()) this.place(b);
    if (this.topper) this.topper.id = '';
  }
  /** Grow the tree from bare pot to full canopy. */
  regrow() { this.stir(5); if (reduced.matches || this.capturing) { this.grow = 1; uniforms.uGrow.value = 1; } else { this.grow = 0; uniforms.uGrow.value = 0; for (const b of this.baubles.values()) b.born = -1; } }

  private syncBaubles(s: TreeState) {
    const keep = new Set(s.hung.map((h) => h.id));
    for (const [id, b] of this.baubles) if (!keep.has(id)) { this.spin.remove(b.root); this.baubles.delete(id); }
    for (const h of s.hung) {
      const recipe = recipeOf(s, h.recipe);
      if (!recipe) continue;
      let b = this.baubles.get(h.id);
      if (!b) {
        const root = new THREE.Group(), swing = new THREE.Group(), holder = new THREE.Group();
        const string = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 5).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#b3121b', roughness: 0.7 }));
        root.add(string, swing); swing.add(holder); this.spin.add(root);
        b = { data: h, key: '', root, swing, holder, string, tilt: new THREE.Vector2(), vel: new THREE.Vector2(), born: this.grow < 1 ? -1 : this.clock.getElapsed(), radius: 0.3 };
        this.baubles.set(h.id, b);
      }
      b.data = h;
      const key = [h.recipe, h.finish, h.colorway].join();
      if (key !== b.key) { b.key = key; void this.skin(b, recipe, key); } else this.place(b);
    }
  }
  private async skin(b: Bauble, recipe: Recipe, key: string) {
    const m = await buildMesh(recipe, { voxel: DETAIL }, 2);
    if (b.key !== key) return;
    b.mesh = m;
    b.holder.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    b.holder.clear();
    this.stir(2);
    const g = geometryOf(m); paintGeometry(g, m, recipe.colors, b.data.colorway, b.data.finish);
    const o = new THREE.Mesh(g, finishMaterial(b.data.finish)); o.castShadow = o.receiveShadow = true;
    b.holder.add(o);
    this.place(b);
    // It may have been picked before its shape was ready.
    if (this.selected === b.data.id && !this.canvas.style.cursor.startsWith('grabbing')) this.select(b.data.id);
  }
  /** World units per printed millimetre. */
  private get perMm() { return 1 / this.heightCm; }

  private place(b: Bauble) {
    const T = this.tree!;
    if (!b.mesh) return;
    const m = b.mesh, tall = m.max[1] - m.min[1], s = (b.data.mm / tall) * this.perMm, drop = (m.hook[1] - m.min[1]) * s, deep = ((m.max[2] - m.min[2]) / 2) * s, wide = ((m.max[0] - m.min[0]) / 2) * s;
    const solid = this.state.species === 'kumquat', taken = solid ? [] : [...this.baubles.values()].filter((o) => o !== b && o.tie).map((o) => o.tie!);
    const tie = T.anchor(b.data.t, b.data.a, taken), a = Math.atan2(tie.x, tie.z);
    b.tie = tie;
    const gap = solid ? Math.max(0.1, 0.09 * drop) : 0.34;
    let y = tie.y - gap, r = Math.hypot(tie.x, tie.z);
    // On the leafy tree, hang clear of the widest leaves beside the ornament.
    if (solid) { const low = T.t(y - drop * 0.75), mid = T.t(y - drop * 0.35); r = Math.max(T.radius(Math.max(0, low)), T.radius(Math.max(0, mid)) * 1.05) + deep * 0.8 + 0.2; if (T.t(y - drop) < -0.09) y += (-0.09 - T.t(y - drop)) * 7; }
    b.root.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    b.root.rotation.y = a;
    b.holder.scale.setScalar(s); b.holder.position.set(-m.hook[0] * s, -m.hook[1] * s, -m.hook[2] * s);
    b.radius = Math.hypot(drop / 2, wide) * 0.92;
    // String from the hook back to the branch
    const local = new THREE.Vector3(0, solid ? gap + 0.12 : gap, solid ? -(r - T.radius(Math.max(0, T.t(y))) * 0.86) : Math.hypot(tie.x, tie.z) - r);
    b.string.scale.y = local.length(); b.string.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), local.normalize());
  }

  private async syncTopper(s: TreeState) {
    const id = s.topper ?? '';
    if (this.topper && this.topper.id === id) return;
    if (this.topper) this.spin.remove(this.topper.g);
    const g = new THREE.Group(); this.topper = { id, g };
    const recipe = id ? recipeOf(s, id) : undefined;
    if (!recipe) return;
    const m = await buildMesh(recipe, { voxel: DETAIL * 0.85, loop: false }, 2);
    if (this.topper.g !== g) return;
    const geo = geometryOf(m); paintGeometry(geo, m, recipe.colors, 'original', 'porcelain');
    const o = new THREE.Mesh(geo, finishMaterial('porcelain')); o.castShadow = true;
    const k = Math.max(1.15, 84 * this.perMm) / (m.max[1] - m.min[1]);
    o.scale.setScalar(k); o.position.y = -m.min[1] * k - (this.state.species === 'kumquat' ? -0.18 : 0.1); g.add(o); g.position.copy(this.tree!.top); this.spin.add(g);
  }

  // ---------- Pointer ----------

  private wire() {
    const el = this.canvas, live = new Map<number, { x: number; y: number }>();
    // clientX rather than offsetX, which some browsers scale wrongly when zoomed.
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    let start = { x: 0, y: 0 }, moved = false, hit: Bauble | null = null, drag: Bauble | null = null, hold = 0, pinch = 0, last = 0;
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId); live.set(e.pointerId, at(e));
      start = at(e); moved = false; this.yawTo = null; this.idle = 0;
      hit = this.inspecting ? null : this.pick(at(e).x, at(e).y, e.pointerType !== 'mouse'); last = performance.now(); this.yawV = 0; this.stir(4);
      // A finger covers several ornaments, so a swipe turns the tree. To move one, pick it first or hold it.
      const it = hit; drag = it && (e.pointerType === 'mouse' || it.data.id === this.selected) ? it : null; clearTimeout(hold);
      if (it && !drag) hold = window.setTimeout(() => { drag = it; it.vel.x += 3; this.stir(4); navigator.vibrate?.(12); }, 380);
      if (live.size === 2) { const [a, b] = [...live.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); hit = drag = null; clearTimeout(hold); }
    });
    el.addEventListener('pointermove', (e) => {
      const p = live.get(e.pointerId);
      if (!p) { if (e.pointerType === 'mouse' && !this.inspecting) el.style.cursor = this.pick(at(e).x, at(e).y) ? 'pointer' : 'grab'; return; }
      const dx = at(e).x - p.x, dy = at(e).y - p.y; p.x = at(e).x; p.y = at(e).y; this.idle = 0; this.stir(3);
      if (live.size === 2) { const [a, b] = [...live.values()], d = Math.hypot(a.x - b.x, a.y - b.y); this.zoomBy(pinch / d); pinch = d; moved = true; return; }
      if (!moved && Math.hypot(at(e).x - start.x, at(e).y - start.y) < (e.pointerType === 'mouse' ? 5 : 9)) return;
      moved = true; clearTimeout(hold); el.style.cursor = 'grabbing';
      if (this.inspecting) return this.bench.drag(dx, dy);
      if (drag) return this.dragTo(drag, at(e).x, at(e).y);
      const k = 5.2 / Math.min(this.h, 1.6 * this.w), now = performance.now(); this.yaw += dx * k; this.yawV = (dx * k) / Math.max(0.008, (now - last) / 1000); last = now;
      this.pitchTo = THREE.MathUtils.clamp(this.pitchTo + dy * 0.0028, -0.04, 0.62);
    });
    const up = (e: PointerEvent) => {
      if (!live.delete(e.pointerId)) return;
      clearTimeout(hold);
      el.style.cursor = 'grab';
      if (performance.now() - last > 90) this.yawV = 0;
      if (drag && moved) this.onMove(drag.data.id, drag.data.t, drag.data.a);
      else if (!moved && !this.inspecting && e.type === 'pointerup') this.onSelect(hit?.data.id ?? null);
      hit = drag = null;
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.idle = 0; this.stir(2); this.zoomBy(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  }
  private zoomBy(k: number) { if (this.inspecting) this.bench.zoomBy(k); else this.zoomTo = THREE.MathUtils.clamp(this.zoomTo * k, 0.36, 1.25); }
  turn(by: number) { this.stir(3); if (this.inspecting) this.bench.drag(by * 120, 0); else { this.yawTo = (this.yawTo ?? this.yaw) + by; this.idle = 0; } }

  private toScreen(v: THREE.Vector3) { v.project(this.camera); return { x: (v.x * 0.5 + 0.5) * this.canvas.clientWidth, y: (0.5 - v.y * 0.5) * this.canvas.clientHeight }; }
  private centre(b: Bauble) { return b.swing.localToWorld(new THREE.Vector3(0, -b.radius * 0.95, 0)); }
  private pick(x: number, y: number, finger = false): Bauble | null {
    let best: Bauble | null = null, bd = Infinity;
    const pxPer = this.h / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    for (const b of this.baubles.values()) {
      if (!b.mesh) continue;
      const c = this.centre(b), dist = c.distanceTo(this.camera.position), out = b.root.getWorldPosition(new THREE.Vector3()).setY(0).normalize();
      if (out.dot(this.camera.position.clone().setY(0).normalize()) < -0.12) continue;
      const own = Math.max(finger ? 10 : 15, (b.radius * pxPer) / dist), p = this.toScreen(c), d = Math.hypot(p.x - x, p.y - y);
      // The front one of those really touched, or failing that, the nearest within a fingertip.
      const rank = d < own ? dist : finger && d < 28 ? 1000 + d : Infinity;
      if (rank < bd) { bd = rank; best = b; }
    }
    return best;
  }
  /** Slide an ornament over the canopy under the pointer. */
  private dragTo(b: Bauble, x: number, y: number) {
    const T = this.tree!, ndc = new THREE.Vector2((x / this.canvas.clientWidth) * 2 - 1, 1 - (y / this.canvas.clientHeight) * 2), ray = new THREE.Raycaster(); ray.setFromCamera(ndc, this.camera);
    const o = ray.ray.origin, d = ray.ray.direction, p = new THREE.Vector3(); let best = Infinity, at = p.clone();
    for (let s = 8; s < 42; s += 0.06) {
      p.copy(o).addScaledVector(d, s); const t = T.t(p.y), gap = Math.hypot(p.x, p.z) - T.radius(THREE.MathUtils.clamp(t, 0, 1)) + Math.max(0, -t, t - 1) * 9;
      if (gap < best) { best = gap; at = p.clone(); } if (gap <= 0) break;
    }
    b.data = { ...b.data, t: THREE.MathUtils.clamp(T.t(at.y), 0, 0.97), a: Math.atan2(at.x, at.z) - this.yaw };
    this.place(b); b.vel.x += 0.02;
  }

  select(id: string | null, face = true) {
    this.stir(3);
    this.selected = id;
    const b = id ? this.baubles.get(id) : undefined;
    if (b && face) { const a = b.mesh ? b.root.rotation.y : b.data.a, now = this.yaw; let d = -a - now; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 0.55) this.yawTo = now + d; }
  }

  // ---------- Show ----------

  /** How much of the stage the panel covers, and how many rows at the bottom it hides completely. */
  setInset(right: number, bottom: number, hidden = 0) {
    if (Math.abs(right - this.inset.right) + Math.abs(bottom - this.inset.bottom) > 1) this.stir(1.5);
    this.inset = { right, bottom }; this.cropTo = Math.max(0, Math.floor(hidden));
    // Uncover at once; cover up only when the camera has finished moving.
    if (this.cropTo < this.crop) { this.crop = this.cropTo; this.resized = true; }
  }
  get celebrating() { return this.crackers.busy || this.lion.dancing; }
  /** The strip of open sky above the roof once the camera has pulled back, at the fireworks' distance. */
  private sky(z: number) {
    const { w, h } = this, tan = Math.tan((this.camera.fov * Math.PI) / 360), D = this.fit(w, h, tan) * WIDE, y0 = 5.55 + this.headroom(h), half = D * tan, eye = y0 + Math.sin(0.07) * D;
    const at = (y: number, d: number) => eye + ((y - eye) * (D - z)) / d;
    return { half: (D - z) * tan * (w / h), low: at(14.3, D + 7), high: at(2 * half - 2.5, D) };
  }
  /** Firecrackers and a lion, then the camera pulls back and the sky spells out your wish. */
  async celebrate(wish: string) {
    if (this.celebrating) return;
    const was = this.state.night;
    this.nightTo = 1; this.onNight(true); this.sound.duck(27); this.yawTo = this.yaw; this.pitchTo = 0.07; this.zoomTo = 1;
    const wait = (s: number) => new Promise((r) => setTimeout(r, s * 1000));
    await wait(was ? 0.1 : 1.1);
    this.sound.gong(); this.crackers.light();
    const fw = this.fireworks, rnd = (a: number, b: number) => lerp(a, b, Math.random()), Z = -22, chars = [...wish.replace(/\s/g, '')].slice(0, 6);
    if (!reduced.matches) this.lion.dance(20);
    await wait(6.5);
    this.liftTo = 1; await wait(1.2);
    const s = this.sky(Z), mid = (s.low + s.high) / 2, tall = s.high - s.low, step = Math.min(tall * 1.05, (s.half * 1.8) / chars.length), size = Math.min(tall * 0.72, step * 0.86);
    const peony = () => fw.peony(rnd(-s.half * 0.8, s.half * 0.8), rnd(s.low + tall * 0.3, s.high - tall * 0.2), Z);
    for (let i = 0; i < 4; i++) { peony(); await wait(rnd(0.5, 0.8)); }
    await wait(0.6);
    // Each character stays lit until the last one has opened, so the whole line can be read.
    for (const [i, ch] of chars.entries()) { void fw.glyph(ch, (i - (chars.length - 1) / 2) * step, mid, Z, size, i % 2 ? '#ff7a4a' : '#ffc94d', 3.4 + (chars.length - i) * 0.75); await wait(0.75); }
    await wait(4.2);
    for (let i = 0; i < 12; i++) { peony(); await wait(0.2); }
    await wait(2.8);
    this.liftTo = 0; await wait(1);
  }
  burstAt(id: string) { this.stir(4); const b = this.baubles.get(id); if (b) this.crackers.confetti(this.centre(b), 26, 0.55); }

  /** Red and gold paper from above, for opening a red packet. */
  shower() { this.stir(6); if (!reduced.matches) for (const x of [-4, 0, 4]) this.crackers.confetti(new THREE.Vector3(x, 10.5, 4), 60, 1.6); }

  // ---------- Frame ----------

  /** Something is moving: draw smoothly for the next few seconds. */
  private stir(seconds: number) { this.busyUntil = Math.max(this.busyUntil, performance.now() + seconds * 1000); }
  private tick() {
    if (this.asleep) return;
    if (!touch) return this.frame();
    const now = performance.now(), gap = now - this.drawn;
    if (this.celebrating || this.lift > 0.01 || (this.inspecting && this.bench.printing)) this.stir(1);
    const lively = now < this.busyUntil;
    if (!this.resized && gap < (lively ? 10 : 27)) return;
    this.drawn = now;
    if (!this.settled && lively && gap < 200 && !this.resized && !meshing()) this.keepUp(gap);
    // Shadows sway slowly enough to be redrawn every other time.
    this.renderer.shadowMap.needsUpdate = this.frames++ % 2 === 0;
    this.frame();
  }
  /** Lowers the resolution on phones that can't hold about 42 frames a second. */
  private keepUp(gap: number) {
    if (this.pace.push(gap) < 50) return;
    const typical = this.pace.sort((a, b) => a - b)[25]; this.pace = [];
    if (typical < 24) return;
    // No faster after the last step: something else sets the pace, such as low power mode. Go back up.
    if (this.slowest && typical > this.slowest * 0.92) { this.sharp = Math.min(1, this.sharp / 0.8); this.settled = true; }
    else { this.slowest = typical; this.sharp *= 0.8; this.settled = this.sharp < 0.55; }
    this.resized = true;
  }

  private resize() {
    const w = this.canvas.parentElement!.clientWidth, h = this.canvas.parentElement!.clientHeight; if (!w || !h) return;
    this.w = w; this.h = h; this.resized = false; this.canvas.style.height = `${h - this.crop}px`;
    this.setSize(w, h, Math.min(devicePixelRatio, w * h > 1_600_000 ? 1.5 : 2) * this.sharp, this.crop);
  }
  private setSize(w: number, h: number, dpr: number, crop = 0) {
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h - crop, false);
    this.composer.setPixelRatio(dpr); this.composer.setSize(w, h - crop); this.bloom.setSize((w * dpr) / 2, ((h - crop) * dpr) / 2);
    this.camera.aspect = w / h; this.bench.camera.aspect = w / h;
    for (const f of [this.crackers, this.fireworks]) f.setPixelRatio(h * dpr);
  }
  /** On a short stage the buttons cover the floor, so show less of it and all of the banner. */
  private headroom(h: number) { return 0.45 * (1 - THREE.MathUtils.smoothstep(h, 500, 800)); }
  /** Far enough back for the tree, and on wide screens the gate, to fit. */
  private fit(w: number, h: number, tan: number) { const aspect = w / h; return Math.max((6.45 + this.headroom(h)) / tan, (aspect < 0.95 ? 4.15 : 5.2) / (tan * aspect)); }
  private frameCamera(w: number, h: number, right: number, bottom: number, crop = 0) {
    const cam = this.camera, vw = Math.max(80, w - right), vh = Math.max(80, h - bottom);
    const tan = Math.tan((cam.fov * Math.PI) / 360) * (vh / h);
    const dist = this.fit(vw, vh, tan) * this.zoom * lerp(1, WIDE, this.lift), ty = lerp(4.2, 5.55 + this.headroom(vh), THREE.MathUtils.smoothstep(this.zoom, 0.36, 1));
    const sh = reduced.matches ? 0 : this.shake * 0.05;
    // Haze is for the hills. Measured from the tree, or a tall phone's distant camera would fade the wall too.
    const fog = this.scene.fog as THREE.Fog; fog.near = Math.max(44, dist + 16); fog.far = fog.near + 76;
    cam.position.set((Math.random() - 0.5) * sh, ty + Math.sin(this.pitch) * dist + (Math.random() - 0.5) * sh, Math.cos(this.pitch) * dist);
    cam.lookAt(0, ty, 0);
    // Slide the frame up like a shift lens, so the walls stay upright.
    const half = dist * tan, up = this.lift * Math.max(0, half - ty - 2.5) * (vh / (2 * half));
    cam.setViewOffset(w, h, right / 2, bottom / 2 - up, w, h - crop);
    cam.updateProjectionMatrix();
  }

  private frame() {
    this.clock.update(); const dt = Math.min(0.05, this.clock.getDelta()), t = this.clock.getElapsed();
    if (this.crop < this.cropTo && Math.abs(this.insetNow.bottom - this.inset.bottom) < 1.5) { this.crop = this.cropTo; this.resized = true; }
    if (this.resized) this.resize();
    const { w, h } = this;
    const ease = (k: number) => 1 - Math.exp(-k * dt);
    this.insetNow.right = lerp(this.insetNow.right, this.inset.right, ease(7)); this.insetNow.bottom = lerp(this.insetNow.bottom, this.inset.bottom, ease(7));

    uniforms.uTime.value = t; uniforms.uWind.value = reduced.matches ? 0.25 : 1;
    if (this.grow < 1) { this.grow = Math.min(1, this.grow + dt / 2.6); uniforms.uGrow.value = this.grow; }
    this.night = lerp(this.night, this.nightTo, ease(2.4)); if (Math.abs(this.night - this.nightTo) < 0.002) this.night = this.nightTo;
    this.light(dt);

    this.idle += dt;
    if (this.yawTo !== null) { this.yaw = lerp(this.yaw, this.yawTo, ease(5)); if (Math.abs(this.yaw - this.yawTo) < 0.002) this.yawTo = null; }
    else { this.yaw += this.yawV * dt * (this.canvas.style.cursor === 'grabbing' ? 0 : 1); this.yawV *= Math.exp(-2.6 * dt); if (this.idle > 7 && !this.selected && !reduced.matches) this.yaw += dt * 0.07 * Math.min(1, (this.idle - 7) / 2); }
    const before = this.spin.rotation.y; this.spin.rotation.y = this.yaw;
    const v = (this.yaw - before) / Math.max(dt, 0.001), acc = THREE.MathUtils.clamp((v - this.lastYawV) / Math.max(dt, 0.001), -60, 60); this.lastYawV = v;
    this.pitch = lerp(this.pitch, this.pitchTo, ease(8)); this.zoom = lerp(this.zoom, this.zoomTo, ease(8));
    this.shake *= Math.exp(-6 * dt); this.lift = lerp(this.lift, this.liftTo, ease(1.6));

    for (const b of this.baubles.values()) {
      if (b.born < 0) { if (this.grow > 0.25 + b.data.t * 0.72) b.born = t; b.root.visible = false; continue; }
      b.root.visible = !!b.mesh;
      const age = Math.max(0, t - b.born), pop = reduced.matches ? 1 : age > 1.2 ? 1 : 1 - Math.exp(-7 * age) * Math.cos(11 * age);
      b.swing.scale.setScalar(Math.max(0.001, pop));
      const w2 = 34, c = 1.5;
      b.vel.x += (-w2 * b.tilt.x - c * b.vel.x + Math.sin(t * 1.3 + b.data.a * 7) * 0.32) * dt;
      b.vel.y += (-w2 * b.tilt.y - c * b.vel.y - acc * 0.2 + Math.sin(t * 0.9 + b.data.t * 20) * 0.32) * dt;
      b.tilt.addScaledVector(b.vel, dt).clampLength(0, 0.5);
      b.swing.rotation.set(b.tilt.x, 0, b.tilt.y);
    }
    const roomy = ((w - this.inset.right) / Math.max(1, h - this.inset.bottom) > 1.02 && h - this.inset.bottom > 440) || this.liftTo > 0;
    this.lanterns.forEach((l, i) => { l.visible = roomy; l.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.035; l.rotation.x = Math.sin(t * 0.63 + i) * 0.03; });
    this.crackers.update(dt); this.fireworks.update(dt); this.lion.update(dt);

    this.frameCamera(w, h, this.insetNow.right, this.insetNow.bottom, this.crop);
    const sel = this.selected ? this.baubles.get(this.selected) : undefined;
    this.ring.visible = !!sel?.mesh && !this.inspecting;
    if (sel?.mesh) { this.ring.position.copy(this.centre(sel)); this.ring.quaternion.copy(this.camera.quaternion); this.ring.scale.setScalar(sel.radius * (1.22 + 0.03 * Math.sin(t * 4))); }
    this.draw(dt, w, h);
  }
  private draw(dt: number, w: number, h: number, crop = this.crop) {
    // By day the glow is barely there. Phones skip it.
    this.bloom.enabled = !touch || this.capturing || (this.night > 0.02 && !this.inspecting);
    if (this.inspecting) {
      this.bench.update(dt, w, h, this.insetNow.right, this.insetNow.bottom, crop);
      this.pass.scene = this.bench.scene; this.pass.camera = this.bench.camera;
      this.bloom.strength = 0.08; this.bloom.threshold = 1.2; this.renderer.toneMappingExposure = 1;
    } else {
      this.pass.scene = this.scene; this.pass.camera = this.camera;
      this.bloom.strength = lerp(0.08, 0.34, this.night); this.bloom.threshold = lerp(1.1, 0.9, this.night); this.renderer.toneMappingExposure = lerp(DAY.exposure, NIGHT.exposure, this.night);
    }
    this.composer.render(dt);
  }
  private light(dt: number) {
    const n = this.night, s = this.sun, c = new THREE.Color();
    uniforms.uNight.value = n;
    s.intensity = lerp(DAY.sun, NIGHT.sun, n); s.color.set(DAY.sunC).lerp(c.set(NIGHT.sunC), n);
    this.hemi.intensity = lerp(DAY.hemi, NIGHT.hemi, n); this.hemi.color.set('#dfeaf5').lerp(c.set('#3a4a86'), n); this.hemi.groundColor.set('#a08a72').lerp(c.set('#3a1210'), n);
    this.scene.environment = this.envs[n > 0.5 ? 1 : 0]; this.scene.environmentIntensity = lerp(DAY.env, NIGHT.env, n);
    (this.scene.fog as THREE.Fog).color.set('#e9e2d6').lerp(c.set('#120b18'), n);
    const flick = 1 + 0.03 * Math.sin(this.clock.getElapsed() * 7);
    this.lamps[0].intensity = this.lamps[1].intensity = 15 * n * flick; this.lamps[2].intensity = 13 * n;
    finishMaterial('glow').emissiveIntensity = lerp(0.22, 1.5, n);
    this.flash *= Math.exp(-9 * dt);
    const f = this.yard.flash; f.intensity *= Math.exp(-2.9 * dt);
    if (this.flash > 0.02 && this.crackers.busy) { f.color.set('#ff9a55'); f.position.set((Math.random() - 0.5) * 10, 5, -3); f.intensity = Math.max(f.intensity, this.flash * 38 * (0.6 + Math.random() * 0.6)); }
  }

  /** Renders one clean frame at any size, for postcards. */
  capture(w: number, h: number): HTMLCanvasElement {
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const keep = [this.pitch, this.zoom, this.inspecting, this.ring.visible, this.lift] as const; this.lift = 0;
    this.capturing = true; this.inspecting = false; this.ring.visible = false; this.pitch = 0.08; this.zoom = 1; uniforms.uGrow.value = 1;
    this.setSize(w, h, 1); this.frameCamera(w, h, 0, 0); this.renderer.shadowMap.needsUpdate = true; this.draw(0, w, h, 0);
    out.getContext('2d')!.drawImage(this.canvas, 0, 0, w, h);
    [this.pitch, this.zoom, this.inspecting, this.ring.visible, this.lift] = keep; uniforms.uGrow.value = this.grow; this.capturing = false;
    this.resized = true; this.stir(1);
    return out;
  }
  get info() { return { tris: this.renderer.info.render.triangles, calls: this.renderer.info.render.calls, gate: GATE.r }; }
}
