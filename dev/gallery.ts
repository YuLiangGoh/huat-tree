/** Every recipe on one sheet. ?ids=lion,goat to focus, ?cols=, ?finish=, ?voxel= */
import * as THREE from 'three';
import '../src/fonts.css';
import { LIBRARY, plaque } from '../src/recipes';
import { finishMaterial, geometryOf, paintGeometry, type FinishId } from '../src/scene/materials';
import { studio } from '../src/scene/env';
import { mesh } from '../src/sdf/pool';

const q = new URLSearchParams(location.search);
const ids = q.get('ids')?.split(',');
const all = ids ? ids.map((i) => LIBRARY.find((r) => r.id === i) ?? plaque(i)) : [...LIBRARY, plaque('吴'), plaque('恭喜发财')];
const cols = +(q.get('cols') ?? Math.ceil(Math.sqrt(all.length * 1.6)));
const rows = Math.ceil(all.length / cols), W = innerWidth, H = innerHeight, cw = W / cols, ch = H / rows;
const finish = (q.get('finish') ?? 'lacquer') as FinishId;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(+(q.get('dpr') ?? 1)); renderer.setSize(W, H); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.append(renderer.domElement);
renderer.setScissorTest(true);
const scene = new THREE.Scene(); scene.background = new THREE.Color(q.get('bg') ?? '#7e1016'); studio(renderer, scene);
const cam = new THREE.PerspectiveCamera(22, cw / ch, 1, 1000);
const t0 = performance.now(); const log: Record<string, string> = {};
await Promise.all(all.map(async (r, i) => {
  const t = performance.now();
  const m = await mesh(r, { voxel: +(q.get('voxel') ?? 0.8), analyze: true });
  const g = geometryOf(m); paintGeometry(g, m, r.colors, 'original', finish);
  const o = new THREE.Mesh(g, finishMaterial(finish)); o.rotation.y = +(q.get('yaw') ?? -0.38);
  const c = new THREE.Vector3((m.min[0] + m.max[0]) / 2, (m.min[1] + m.max[1]) / 2, (m.min[2] + m.max[2]) / 2);
  const R = Math.hypot(m.max[0] - m.min[0], m.max[1] - m.min[1]) / 2;
  o.position.copy(c.clone().multiplyScalar(-1).applyEuler(o.rotation));
  scene.add(o);
  cam.position.set(0, R * 0.7, (R * 1.12) / Math.tan((11 * Math.PI) / 180) / Math.min(1, cam.aspect)); cam.lookAt(0, 0, 0);
  const x = (i % cols) * cw, y = H - (Math.floor(i / cols) + 1) * ch;
  renderer.setViewport(x, y, cw, ch); renderer.setScissor(x, y, cw, ch); renderer.render(scene, cam); scene.remove(o);
  const p = m.report!;
  log[r.id] = `${p.triangles}t open${p.openEdges} solids${p.solids} thin${p.thinnestMm.toFixed(2)} over${p.overhangPct.toFixed(0)}% ${p.size.map((v) => v.toFixed(0)).join('x')} ${(performance.now() - t).toFixed(0)}ms`;
}));
console.log('GALLERY', (performance.now() - t0).toFixed(0) + 'ms', JSON.stringify(log, null, 1));
(window as never as { done: unknown }).done = log;
