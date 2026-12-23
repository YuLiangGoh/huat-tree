/** Small rendered pictures of ornaments, drawn when they scroll into view. */
import * as THREE from 'three';
import { DETAIL } from '../device';
import { studio } from '../scene/env';
import { finishMaterial, geometryOf, paintGeometry, type Colorway, type FinishId } from '../scene/materials';
import { mesh } from '../sdf/pool';
import type { Recipe } from '../sdf/types';
import { h } from './dom';

const PX = 176;
let kit: { r: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera } | undefined;
function studioKit() {
  if (kit) return kit;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setSize(PX, PX, false); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); studio(r, scene);
  const sun = new THREE.DirectionalLight('#fff2dd', 1.3); sun.position.set(-4, 7, 6); scene.add(sun);
  return (kit = { r, scene, cam: new THREE.PerspectiveCamera(22, 1, 1, 1500) });
}

const jobs = new WeakMap<Element, () => void>();
const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); jobs.get(e.target)?.(); } }, { rootMargin: '160px' });

export function thumb(recipe: Recipe, finish: FinishId = 'lacquer', colorway: Colorway = 'original'): HTMLCanvasElement {
  const el = h('canvas', { class: 'thumb', width: PX, height: PX, 'aria-hidden': 'true' });
  jobs.set(el, () => void mesh(recipe, { voxel: DETAIL }, 0).then((m) => {
    const { r, scene, cam } = studioKit(), g = geometryOf(m); paintGeometry(g, m, recipe.colors, colorway, finish);
    const o = new THREE.Mesh(g, finishMaterial(finish)); o.rotation.y = -0.38;
    const mid = new THREE.Vector3((m.min[0] + m.max[0]) / 2, (m.min[1] + m.max[1]) / 2, (m.min[2] + m.max[2]) / 2), R = Math.max(Math.hypot(m.max[0] - m.min[0], m.max[2] - m.min[2]) * 0.92, m.max[1] - m.min[1]) / 2;
    o.position.copy(mid.multiplyScalar(-1).applyEuler(o.rotation)); scene.add(o);
    cam.position.set(0, R * 0.7, (R * 1.12) / Math.tan((11 * Math.PI) / 180)); cam.lookAt(0, 0, 0);
    r.render(scene, cam); el.getContext('2d')!.drawImage(r.domElement, 0, 0); el.classList.add('on');
    scene.remove(o); g.dispose();
  }).catch(() => el.classList.add('on')));
  seen.observe(el);
  return el;
}
