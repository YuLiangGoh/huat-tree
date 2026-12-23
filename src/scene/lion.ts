/** A two-person lion that comes out to dance round the tree. The head is the ornament recipe, blown up. */
import * as THREE from 'three';
import type { MeshData } from '../sdf/types';
import { finishMaterial, geometryOf, paintGeometry } from './materials';
import { lerp, smooth } from './rng';

const RINGS = 26, SIDES = 18;

export class Lion {
  readonly group = new THREE.Group();
  private head = new THREE.Group();
  private body: THREE.Mesh;
  private fur: THREE.InstancedMesh;
  private legs: THREE.Mesh[] = [];
  private shoes: THREE.Mesh[] = [];
  private tail: THREE.Mesh;
  private t = 0;
  private len = 0;
  private playing = false;
  beat = 60 / 138;
  onBeat?: (n: number) => void;
  private lastBeat = -1;

  constructor() {
    const g = new THREE.BufferGeometry(), n = (RINGS + 1) * (SIDES + 1), idx: number[] = [], col = new Float32Array(n * 3);
    const red = new THREE.Color('#c9151e'), gold = new THREE.Color('#f0b33c'), green = new THREE.Color('#16845b'), c = new THREE.Color();
    for (let i = 0; i <= RINGS; i++) for (let s = 0; s <= SIDES; s++) {
      const a = (s / SIDES) * Math.PI * 2, spine = Math.cos(a) > 0.86;
      c.copy(spine ? green : Math.floor(i / 2) % 3 === 2 ? gold : red); c.toArray(col, (i * (SIDES + 1) + s) * 3);
      if (i < RINGS && s < SIDES) { const q = i * (SIDES + 1) + s; idx.push(q, q + 1, q + SIDES + 1, q + 1, q + SIDES + 2, q + SIDES + 1); }
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
    this.body = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, sheen: 0.8, sheenColor: new THREE.Color('#ffb08a'), side: THREE.DoubleSide }));
    this.body.castShadow = this.body.receiveShadow = true; this.body.frustumCulled = false;
    this.fur = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.085, 1), new THREE.MeshPhysicalMaterial({ color: '#fffaf0', roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#ffffff') }), 220);
    this.fur.castShadow = true; this.fur.frustumCulled = false;
    const trouser = new THREE.MeshPhysicalMaterial({ color: '#f0b33c', roughness: 0.6, sheen: 0.6 }), shoe = new THREE.MeshStandardMaterial({ color: '#c9151e', roughness: 0.6 });
    for (let i = 0; i < 4; i++) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.62, 4, 10), trouser), s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8).scale(0.9, 0.55, 1.35), shoe);
      leg.castShadow = s.castShadow = true; this.legs.push(leg); this.shoes.push(s);
    }
    this.tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.8, 10).translate(0, 0.4, 0), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.9 }));
    this.group.add(this.head, this.body, this.fur, ...this.legs, ...this.shoes, this.tail);
    this.group.visible = false;
  }
  dress(mesh: MeshData, colors: Record<string, string>) {
    const g = geometryOf(mesh); paintGeometry(g, mesh, colors, 'original', 'porcelain');
    const m = new THREE.Mesh(g, finishMaterial('porcelain')); m.scale.setScalar(0.034); m.castShadow = true;
    this.head.clear(); this.head.add(m);
  }
  get dancing() { return this.playing; }
  dance(seconds = 19) { this.len = seconds; this.t = 0; this.lastBeat = -1; this.playing = true; this.group.visible = true; }

  /** Where the dancers are at path time u, circling just inside the wall. */
  private at(u: number, out: THREE.Vector3) {
    const a = Math.PI * 0.86 - u * 0.62, r = 4.75 + 0.35 * Math.sin(u * 1.7);
    return out.set(Math.cos(a) * r * 1.08, -0.42, Math.sin(a) * r * 0.98 + 0.25);
  }
  update(dt: number) {
    if (!this.playing) return;
    this.t += dt;
    const beats = this.t / this.beat, nBeat = Math.floor(beats);
    if (nBeat !== this.lastBeat) { this.lastBeat = nBeat; if (this.t < this.len) this.onBeat?.(nBeat); }
    const inOut = Math.min(smooth(0, 1.1, this.t), smooth(this.len + 0.6, this.len - 0.6, this.t));
    if (this.t > this.len + 0.7) { this.playing = false; this.group.visible = false; return; }
    // Walk in bursts, stop to shake the head, rear up once a phrase.
    const ph = beats / 8, prog = Math.floor(ph) + smooth(0, 0.62, ph % 1), u = prog * 1.42;
    const rear = Math.floor(ph) % 2 === 1 ? smooth(0.62, 0.72, ph % 1) * smooth(1, 0.9, ph % 1) : 0, shake = smooth(0.6, 0.68, ph % 1) * smooth(1, 0.94, ph % 1);
    const hop = Math.abs(Math.sin(beats * Math.PI)), v = new THREE.Vector3(), w = new THREE.Vector3();
    const hp = this.at(u, new THREE.Vector3()), ahead = this.at(u + 0.08, v).clone().sub(hp).normalize();
    const facing = Math.atan2(ahead.x, ahead.z), look = new THREE.Vector3(0, 0, 13).sub(hp), toCam = Math.atan2(look.x, look.z);
    let d = toCam - facing; d = Math.atan2(Math.sin(d), Math.cos(d));
    const headYaw = facing + d * lerp(0.35, 0.92, shake);
    const lift = 1.55 + hop * 0.24 + rear * 1.05;
    this.head.position.set(hp.x, hp.y + lift, hp.z).addScaledVector(ahead, 0.25);
    this.head.rotation.set(Math.sin(beats * Math.PI) * 0.17 - rear * 0.24, headYaw + Math.sin(beats * Math.PI * 2) * 0.3 * shake, Math.sin(beats * Math.PI) * 0.2, 'YXZ');
    this.head.scale.setScalar(inOut);

    const P = this.body.geometry.attributes.position as THREE.BufferAttribute, spine: THREE.Vector3[] = [], q = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), m = new THREE.Matrix4();
    let f = 0;
    for (let i = 0; i <= RINGS; i++) {
      const s = i / RINGS, c = this.at(u - s * 0.52 - 0.02, new THREE.Vector3());
      const wave = Math.sin(beats * Math.PI - s * 4.4) * 0.12;
      c.y += lerp(lift - 0.1, 1.12, smooth(0, 0.62, s)) + wave - 0.26 * Math.sin(s * Math.PI); if (i === 0) c.lerp(this.head.position, 0.6);
      spine.push(c);
    }
    for (let i = 0; i <= RINGS; i++) {
      const s = i / RINGS, c = spine[i]; q.copy(spine[Math.max(0, i - 1)]).sub(spine[Math.min(RINGS, i + 1)]).normalize(); side.crossVectors(up, q).normalize();
      const wide = (0.5 + 0.09 * Math.sin(s * Math.PI)) * (i === RINGS ? 0.25 : 1) * inOut, tall = (0.42 + 0.03 * Math.sin(i * Math.PI)) * (i === RINGS ? 0.3 : 1) * inOut;
      for (let k = 0; k <= SIDES; k++) {
        const a = (k / SIDES) * Math.PI * 2, cy = Math.cos(a), sx = Math.sin(a), skirt = cy < -0.2 ? 0.16 : 0;
        w.copy(c).addScaledVector(side, sx * wide * (1 + skirt)).addScaledVector(up, cy > 0 ? cy * tall : cy * tall * 1.25);
        P.setXYZ(i * (SIDES + 1) + k, w.x, w.y, w.z);
        if (i % 2 === 0 && i < RINGS && f < 220 && Math.abs(Math.abs(a - Math.PI) - 0.75) < 0.3) this.fur.setMatrixAt(f++, m.makeScale(inOut, inOut, inOut).setPosition(w.x, w.y - 0.03, w.z));
      }
    }
    this.fur.count = f; this.fur.instanceMatrix.needsUpdate = true; P.needsUpdate = true; this.body.geometry.computeVertexNormals();
    // Four feet, two dancers
    for (let i = 0; i < 4; i++) {
      const back = i > 1, s = back ? 0.86 : 0.1, sgn = i % 2 ? 1 : -1, c = this.at(u - s * 0.52, v), k = this.at(u - s * 0.52 + 0.05, w).sub(c).normalize(); side.crossVectors(up, k);
      const step = Math.max(0, Math.sin(beats * Math.PI + (i % 2 ? Math.PI : 0) + (back ? 0.8 : 0))) * 0.34, high = !back ? rear * 0.95 : 0;
      const x = c.x + side.x * 0.24 * sgn, z = c.z + side.z * 0.24 * sgn;
      this.shoes[i].position.set(x, c.y + 0.09 + step + high, z); this.shoes[i].rotation.y = Math.atan2(k.x, k.z); this.legs[i].position.set(x, c.y + 0.52 + step * 0.7 + high, z);
      this.legs[i].scale.setScalar(inOut); this.shoes[i].scale.setScalar(inOut);
    }
    this.tail.position.copy(spine[RINGS]); this.tail.rotation.set(-0.7, facing, Math.sin(beats * Math.PI * 2) * 0.6, 'YXZ'); this.tail.scale.setScalar(inOut);
  }
}
