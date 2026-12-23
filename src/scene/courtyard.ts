/** The set: a white garden wall with a moon gate, spring couplets, slate tiles, and mountains beyond. */
import * as THREE from 'three';
import { FONT, loadGlyphs } from '../sdf/glyph';
import { rng } from './rng';
import { uniforms } from './tree';

export const GATE = { x: 0, y: 5.75, r: 5.15, z: -6.6 };

function plaster() {
  const S = 1024, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d')!, r = rng(5);
  g.fillStyle = '#f1efea'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) {
    const x = r() * S, y = r() * S, q = 30 + r() * 150, a = g.createRadialGradient(x, y, 0, x, y, q), c = r() < 0.5 ? '120,112,98' : '255,253,248';
    a.addColorStop(0, `rgba(${c},${0.03 + r() * 0.05})`); a.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = a; g.fillRect(x - q, y - q, q * 2, q * 2);
  }
  // Rain streaks from the eaves
  for (let i = 0; i < 90; i++) { const x = r() * S, h = 60 + r() * 330, a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, `rgba(88,88,82,${0.05 + r() * 0.09})`); a.addColorStop(1, 'rgba(88,88,82,0)'); g.fillStyle = a; g.fillRect(x, 0, 2 + r() * 9, h); }
  const eave = g.createLinearGradient(0, 0, 0, 105); eave.addColorStop(0, 'rgba(58,54,52,.62)'); eave.addColorStop(0.45, 'rgba(58,54,52,.42)'); eave.addColorStop(1, 'rgba(58,54,52,0)'); g.fillStyle = eave; g.fillRect(0, 0, S, 105);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1 / 13.6, 1 / 13.6); t.offset.set(0, 0.035); t.anisotropy = 8;
  return t;
}

function paving() {
  const S = 2048, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d')!, r = rng(11), c = S / 2;
  g.fillStyle = '#5d5b56'; g.fillRect(0, 0, S, S);
  // Rings of cut stone around the tree
  const rings = [0, 150, 270, 400, 545, 700, 870, 1060, 1270, 1500];
  for (let i = 0; i < rings.length - 1; i++) {
    const n = i === 0 ? 1 : 6 + i * 5, off = r();
    for (let k = 0; k < n; k++) {
      const a0 = ((k + off) / n) * Math.PI * 2, a1 = ((k + 1 + off) / n) * Math.PI * 2, l = 43 + r() * 12;
      g.beginPath(); g.arc(c, c, rings[i + 1] - 4, a0 + 0.004, a1 - 0.004); g.arc(c, c, rings[i] + 2, a1 - 0.004, a0 + 0.004, true); g.closePath();
      g.fillStyle = `hsl(${30 + r() * 24} ${2 + r() * 4}% ${l + 6}%)`; g.fill();
      g.strokeStyle = 'rgba(40,38,34,.45)'; g.lineWidth = 2.5; g.stroke();
    }
  }
  const d = g.getImageData(0, 0, S, S);
  for (let i = 0; i < d.data.length; i += 4) { const n = (r() - 0.5) * 20; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Red paper with gold flecks and brush lettering. */
class Scroll {
  readonly mesh: THREE.Mesh;
  private cv = document.createElement('canvas');
  private tex: THREE.CanvasTexture;
  private want = '';
  constructor(w: number, h: number, private vertical: boolean) {
    const s = 1150 / Math.max(w, h);
    this.cv.width = Math.round(w * s); this.cv.height = Math.round(h * s);
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const g = new THREE.PlaneGeometry(w, h, 1, 24), p = g.attributes.position;
    // Paper never hangs quite flat.
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 + 0.025 * Math.sin(p.getY(i) * 1.9 + w) + (Math.abs(p.getY(i)) > h * 0.46 ? 0.05 : 0));
    g.computeVertexNormals();
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.78, side: THREE.DoubleSide }));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  async write(text: string) {
    this.want = text;
    await loadGlyphs(text);
    if (this.want !== text) return;
    const { width: W, height: H } = this.cv, g = this.cv.getContext('2d')!, r = rng(text.length * 7 + W);
    g.fillStyle = '#c01019'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(247,200,96,${0.12 + r() * 0.5})`; const s = 1 + r() * 5; g.fillRect(r() * W, r() * H, s, s * (0.4 + r())); }
    g.strokeStyle = 'rgba(247,200,96,.85)'; g.lineWidth = 5; g.strokeRect(14, 14, W - 28, H - 28); g.lineWidth = 2; g.strokeRect(24, 24, W - 48, H - 48);
    const chars = [...text], n = chars.length;
    const cell = this.vertical ? Math.min((H - 80) / Math.max(n, 1), W * 1.05) : Math.min((W - 80) / Math.max(n, 1), H * 1.05);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#100b0a';
    chars.forEach((ch, i) => {
      const k = i - (n - 1) / 2, step = this.vertical ? Math.min((H - 80) / Math.max(n, 1), cell * 1.35) : Math.min((W - 80) / Math.max(n, 1), cell * 1.35);
      const size = Math.min(cell * 0.94, (this.vertical ? W : H) * 0.8);
      g.font = FONT.brush(size);
      const m = g.measureText(ch), dy = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, x = this.vertical ? W / 2 : W / 2 + k * step, y = this.vertical ? H / 2 + k * step : H / 2;
      g.save(); g.translate(x, y + dy); g.rotate((r() - 0.5) * 0.03); g.fillText(ch, 0, 0); g.restore();
    });
    this.tex.needsUpdate = true;
  }
}

export interface Courtyard {
  group: THREE.Group;
  setCouplet(right: string, left: string, top: string): Promise<unknown>;
  setNight(n: number): void;
  /** Firework light washing over the wall. */
  flash: THREE.PointLight;
}

export function buildCourtyard(): Courtyard {
  const group = new THREE.Group(), r = rng(3);

  // Wall with a round doorway
  const W = 60, H = 13.1;
  const s = new THREE.Shape().moveTo(-W / 2, -0.46).lineTo(W / 2, -0.46).lineTo(W / 2, H).lineTo(-W / 2, H).closePath();
  s.holes.push(new THREE.Path().absarc(GATE.x, GATE.y, GATE.r, 0, Math.PI * 2, true));
  const wallMat = new THREE.MeshStandardMaterial({ map: plaster(), roughness: 0.95 });
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false, curveSegments: 96 }), wallMat);
  wall.position.z = GATE.z - 0.7; wall.receiveShadow = true;
  group.add(wall);
  const slate = new THREE.MeshStandardMaterial({ color: '#4c5155', roughness: 0.7 });
  const rim = new THREE.Mesh(new THREE.RingGeometry(GATE.r - 0.02, GATE.r + 0.34, 128, 1), new THREE.MeshStandardMaterial({ color: '#6d7174', roughness: 0.65 }));
  rim.position.set(GATE.x, GATE.y, GATE.z + 0.015); rim.receiveShadow = true;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(GATE.r + 0.34, 0.075, 10, 128), slate); lip.position.set(GATE.x, GATE.y, GATE.z + 0.03); lip.castShadow = true;
  const lip2 = new THREE.Mesh(new THREE.TorusGeometry(GATE.r, 0.075, 10, 128), slate); lip2.position.copy(lip.position);
  group.add(rim, lip, lip2);

  // Tiled eave: rows of half-round tiles with disc ends
  const tileGeo = new THREE.CylinderGeometry(0.2, 0.2, 1.5, 12, 1, false), endGeo = new THREE.CylinderGeometry(0.225, 0.225, 0.07, 16);
  const count = Math.floor(W / 0.52), tiles = new THREE.InstancedMesh(tileGeo, slate, count), ends = new THREE.InstancedMesh(endGeo, new THREE.MeshStandardMaterial({ color: '#5d6367', roughness: 0.6 }), count);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.42, 0, 0)), dir = new THREE.Vector3(0, 1, 0).applyQuaternion(q), m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), tint = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const p = new THREE.Vector3(-W / 2 + i * 0.52, H + 0.34, GATE.z + 0.22);
    tiles.setMatrixAt(i, m.compose(p, q, one)); tiles.setColorAt(i, tint.setScalar(0.85 + r() * 0.35));
    ends.setMatrixAt(i, m.compose(p.clone().addScaledVector(dir, 0.76), q, one));
  }
  tiles.receiveShadow = true;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.16, 1.5), new THREE.MeshStandardMaterial({ color: '#3a3f43', roughness: 0.8 })); slab.position.set(0, H + 0.2, GATE.z + 0.2); slab.rotation.x = 0.42;
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, W, 12).rotateZ(Math.PI / 2), slate); ridge.position.set(0, H + 0.86, GATE.z - 0.45);
  group.add(tiles, ends, slab, ridge);

  // Floor and plinth
  const floorTex = paving();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(68, 34).rotateX(-Math.PI / 2).translate(0, 0, 17 + GATE.z - 0.75), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 }));
  const uv = floor.geometry.attributes.uv, fp = floor.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + fp.getX(i) / 40, 0.5 - fp.getZ(i) / 40); floorTex.wrapS = floorTex.wrapT = THREE.ClampToEdgeWrapping;
  floor.position.y = -0.42; floor.receiveShadow = true;
  group.add(floor);

  // Couplets: the first line hangs on the right as you face the door.
  const right = new Scroll(1.5, 8.6, true), left = new Scroll(1.5, 8.6, true), top = new Scroll(5.2, 1.22, false);
  right.mesh.position.set(7.15, 5.6, GATE.z + 0.03); left.mesh.position.set(-7.15, 5.6, GATE.z + 0.03); top.mesh.position.set(0, 12.05, GATE.z + 0.06);
  group.add(right.mesh, left.mesh, top.mesh);

  // Beyond the gate: sky, ink mountains, mist. No moon, because New Year always falls on a new moon.
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(240, 130).translate(0, 34, 0), new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uNight: uniforms.uNight }, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 p; uniform float uTime, uNight;
      float h(float n){ return fract(sin(n) * 43758.5453); }
      float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h(i), h(i+1.), f); }
      float ridge(float x, float s){ return n1(x*.11+s)*.62 + n1(x*.29+s*2.)*.26 + n1(x*.83+s*3.)*.09 + n1(x*2.3+s)*.03; }
      void main(){
        float y = p.y + 8.;
        vec3 day = mix(vec3(.98,.86,.74), vec3(.62,.78,.86), smoothstep(-4., 20., y));
        vec3 dark = mix(vec3(.16,.075,.13), vec3(.012,.018,.06), smoothstep(-6., 16., y));
        vec3 c = mix(day, dark, uNight);
        vec2 g = floor(p * 4.); float st = step(.982, h2(g)); vec2 f = fract(p * 4.) - .5;
        c += st * uNight * smoothstep(.2, 0., length(f)) * (.5 + .5 * sin(uTime * (1. + 2. * h2(g + 3.)) + h2(g) * 60.)) * smoothstep(-2., 8., y) * 1.3;
        for (int i = 0; i < 4; i++) {
          float k = float(i);
          float top = 7.2 - k * 2.3 + ridge(p.x + k * 31. , k * 7. + 2.) * (9. - k * 1.2) - 5.2;
          float a = smoothstep(top + .12, top - .12, y);
          vec3 md = mix(vec3(.66,.76,.78), vec3(.2,.36,.36), k / 3.);
          vec3 mn = mix(vec3(.07,.05,.11), vec3(.012,.014,.03), k / 3.);
          float mist = smoothstep(top - 5.2, top - .4, y);
          vec3 mc = mix(mix(md, vec3(.95,.89,.82), (1. - mist) * .85), mix(mn, vec3(.13,.07,.11), (1. - mist) * .7), uNight);
          c = mix(c, mc, a);
        }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.position.set(0, 10, -46); sky.renderOrder = -10;
  group.add(sky);

  const flash = new THREE.PointLight('#ffb070', 0, 60, 1.4);
  flash.position.set(0, 9, -3);
  group.add(flash);

  return {
    group, flash,
    setCouplet: (a, b, t) => Promise.all([right.write(a), left.write(b), top.write(t)]),
    setNight: () => {},
  };
}
