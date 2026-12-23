/** The workbench: one ornament on a print bed, with a layer-by-layer replay. */
import * as THREE from 'three';
import type { MeshData, Recipe } from '../sdf/types';
import { geometryOf, makeFinish, paintGeometry, type Colorway, type FinishId } from './materials';
import { lerp, smooth } from './rng';

const MM = 0.1;

function bed() {
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#2b2622'; g.fillRect(0, 0, S, S);
  const n = 14, c = S / n;
  for (let i = 0; i <= n; i++) { g.strokeStyle = i % 2 ? 'rgba(240,190,90,.13)' : 'rgba(240,190,90,.34)'; g.lineWidth = i % 2 ? 1.5 : 2.5; g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, S); g.moveTo(0, i * c); g.lineTo(S, i * c); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export class Bench {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  private table = new THREE.Group();
  private model?: THREE.Mesh;
  private plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e3);
  private head = new THREE.Group();
  private hot = new THREE.PointLight('#ff8a3c', 0, 5, 1.6);
  private size = 6;
  private yaw = 0.5;
  private vel = 0.5;
  private pitch = 0.24;
  private zoom = 1;
  private layer = -1;
  private wide = 3;
  onLayer?: (mm: number, total: number, done: boolean) => void;

  constructor(env: THREE.Texture) {
    const s = this.scene;
    s.background = new THREE.Color('#7c1217'); s.environment = env; s.environmentIntensity = 0.8;
    const sun = new THREE.DirectionalLight('#fff0dc', 3); sun.position.set(-6, 13, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02; sun.shadow.radius = 6;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 14, bottom: -8, near: 1, far: 40 });
    const back = new THREE.DirectionalLight('#ffb27c', 1.6); back.position.set(7, 5, -9);
    s.add(sun, back, this.table);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(14, 0.28, 14), [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial(i === 2 ? { map: bed(), roughness: 0.62, metalness: 0.15 } : { color: '#1c1815', roughness: 0.5 })));
    plate.position.y = -0.14; plate.receiveShadow = true; this.table.add(plate);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8e151b', roughness: 0.9 })); floor.position.y = -0.3; floor.receiveShadow = true; s.add(floor);
    s.fog = new THREE.Fog('#7c1217', 26, 58);
    const brass = new THREE.MeshStandardMaterial({ color: '#e0a83e', metalness: 1, roughness: 0.28 }), steel = new THREE.MeshStandardMaterial({ color: '#3b3f45', metalness: 0.6, roughness: 0.4 });
    this.head.add(new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 18).rotateX(Math.PI).translate(0, 0.31, 0), brass), new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 6).translate(0, 0.77, 0), brass), new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.8, 1.15).translate(0, 1.32, 0), steel));
    this.head.visible = false; this.head.add(this.hot); this.table.add(this.head);
  }

  show(mesh: MeshData, recipe: Recipe, finish: FinishId, colorway: Colorway) {
    if (this.model) { this.table.remove(this.model); this.model.geometry.dispose(); (this.model.material as THREE.Material).dispose(); }
    const g = geometryOf(mesh); paintGeometry(g, mesh, recipe.colors, colorway, finish);
    const mat = makeFinish(finish); mat.side = THREE.DoubleSide; mat.clippingPlanes = [this.plane]; mat.clipShadows = true;
    if (finish === 'glow') mat.emissiveIntensity = 1.5;
    const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true;
    o.scale.setScalar(MM); o.position.set((-(mesh.min[0] + mesh.max[0]) / 2) * MM, -mesh.min[1] * MM, (-(mesh.min[2] + mesh.max[2]) / 2) * MM);
    this.model = o; this.table.add(o);
    this.size = (mesh.max[1] - mesh.min[1]) * MM; this.wide = Math.max(mesh.max[0] - mesh.min[0], mesh.max[2] - mesh.min[2]) * MM;
  }
  replay() { this.layer = 0; }
  get printing() { return this.layer >= 0; }
  finishNow() { if (this.layer >= 0) { this.layer = -1; this.onLayer?.(this.size * 10, this.size * 10, true); } }
  drag(dx: number, dy: number) { this.yaw += dx * 0.008; this.vel = dx * 0.25; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.006, -0.02, 1.25); }
  zoomBy(k: number) { this.zoom = THREE.MathUtils.clamp(this.zoom * k, 0.4, 1.9); }

  update(dt: number, w: number, h: number, right: number, bottom: number, crop = 0) {
    this.vel = lerp(this.vel, this.printing ? 0.16 : 0.32, 1 - Math.exp(-2 * dt)); this.yaw += this.vel * dt; this.table.rotation.y = this.yaw;
    if (this.layer >= 0) {
      // Slow over the first layers, as a printer does.
      this.layer += (dt / 7.5) * this.size * lerp(0.45, 1.15, smooth(0, 0.12, this.layer / this.size));
      const y = Math.min(this.layer, this.size), a = performance.now() / 1000;
      this.plane.constant = y; this.head.visible = true;
      this.head.position.set(Math.sin(a * 9.1) * this.wide * 0.34, y, Math.cos(a * 7.3) * this.wide * 0.3); this.hot.intensity = 7;
      this.onLayer?.(y * 10, this.size * 10, false);
      if (this.layer >= this.size * 1.02) this.finishNow();
    } else { this.plane.constant = 1e3; this.head.visible = false; this.hot.intensity = 0; }
    const cam = this.camera, vw = Math.max(80, w - right), vh = Math.max(80, h - bottom), tan = Math.tan((cam.fov * Math.PI) / 360) * (vh / h), half = Math.max(this.size * 0.68, 2.4);
    const dist = Math.max(half / tan, Math.max(this.wide * 0.75, 2.6) / (tan * (vw / vh))) * this.zoom + this.wide * 0.4, ty = this.size * 0.47;
    // Measured from the ornament: on a phone the camera stands far back, and the haze would swallow it.
    const fog = this.scene.fog as THREE.Fog; fog.near = Math.max(26, dist + 8); fog.far = fog.near + 32;
    cam.position.set(0, ty + Math.sin(this.pitch) * dist, Math.cos(this.pitch) * dist); cam.lookAt(0, ty, 0);
    cam.setViewOffset(w, h, right / 2, bottom / 2, w, h - crop); cam.updateProjectionMatrix();
  }
}
