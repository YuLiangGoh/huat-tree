/** Finishes shared by the tree, the thumbnails and the inspector. */
import * as THREE from 'three';
import type { MeshData } from '../sdf/types';

export type FinishId = 'silk' | 'lacquer' | 'porcelain' | 'gold' | 'jade' | 'glow';
export const FINISHES: { id: FinishId; name: string; zh: string; zhName: string; note: string; zhNote: string }[] = [
  { id: 'lacquer', name: 'Lacquer', zh: '漆', zhName: '大漆', note: 'Deep gloss, like a temple door', zhNote: '像庙门一样油亮' },
  { id: 'porcelain', name: 'Porcelain', zh: '瓷', zhName: '瓷器', note: 'Pale glaze, soft highlights', zhNote: '釉色淡雅，光泽柔和' },
  { id: 'silk', name: 'Silk PLA', zh: '丝', zhName: '丝绸 PLA', note: 'How it looks off a printer, layer lines and all', zhNote: '刚打印出来的样子，层纹都看得见' },
  { id: 'gold', name: 'Gold leaf', zh: '金', zhName: '金箔', note: 'Gilded all over', zhNote: '通体贴金' },
  { id: 'jade', name: 'Jade', zh: '玉', zhName: '玉石', note: 'Cool green stone', zhNote: '清凉的绿玉' },
  { id: 'glow', name: 'Lit', zh: '灯', zhName: '点灯', note: 'A fairy light inside', zhNote: '里面放一颗小灯' },
];

export type Colorway = 'original' | 'vermilion' | 'kumquat' | 'cobalt' | 'peach' | 'ink';
export const COLORWAYS: { id: Colorway; name: string; zh: string; swatch: [string, string]; map?: Record<string, string> }[] = [
  { id: 'original', name: 'Original', zh: '原色', swatch: ['#c9151e', '#2f7d3b'] },
  { id: 'vermilion', name: 'Vermilion', zh: '朱红', swatch: ['#c9151e', '#e6ac3d'], map: { main: '#c9151e', trim: '#e6ac3d', accent: '#8e0d14' } },
  { id: 'kumquat', name: 'Kumquat', zh: '金桔', swatch: ['#f28a12', '#2f7d3b'], map: { main: '#f28a12', trim: '#ffd36b', accent: '#2f7d3b' } },
  { id: 'cobalt', name: 'Blue and white', zh: '青花', swatch: ['#1f4fa8', '#f4f6f8'], map: { main: '#f4f6f8', trim: '#1f4fa8', accent: '#3f74cf' } },
  { id: 'peach', name: 'Peach blossom', zh: '桃花', swatch: ['#f28ba2', '#fff0ee'], map: { main: '#f28ba2', trim: '#fff0ee', accent: '#c43d63' } },
  { id: 'ink', name: 'Ink and gold', zh: '墨金', swatch: ['#26211f', '#e6ac3d'], map: { main: '#26211f', trim: '#e6ac3d', accent: '#c9151e' } },
];

const materials = new Map<string, THREE.MeshPhysicalMaterial>();

export function finishMaterial(id: FinishId): THREE.MeshPhysicalMaterial {
  const hit = materials.get(id);
  if (hit) return hit;
  const m = makeFinish(id);
  materials.set(id, m);
  return m;
}

export function makeFinish(id: FinishId): THREE.MeshPhysicalMaterial {
  const base = { vertexColors: true, color: 0xffffff };
  switch (id) {
    case 'lacquer': return new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.42, metalness: 0.02, clearcoat: 1, clearcoatRoughness: 0.09 });
    case 'porcelain': return new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.6, clearcoat: 0.85, clearcoatRoughness: 0.16 });
    case 'gold': return new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.24, metalness: 1, clearcoat: 0.25, clearcoatRoughness: 0.3 });
    case 'jade': return new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.12, sheen: 1, sheenColor: new THREE.Color('#8ff0b4'), sheenRoughness: 0.35, emissive: '#0c4a2c', emissiveIntensity: 0.32 });
    case 'glow': {
      const m = new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.7, emissive: '#ffffff', emissiveIntensity: 1 });
      // Glow in each part's own colour, warmest where the shell faces you.
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>',
          'float facing = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.);\n totalEmissiveRadiance *= (vColor.rgb * vec3(1.05, .8, .5) + vec3(.16, .045, .0) * vColor.r) * (.25 + .95 * facing * facing);');
      };
      return m;
    }
    case 'silk': {
      const m = new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.36, metalness: 0.18, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color('#ffe9c8') });
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying float vLayerY;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vLayerY = position.y;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying float vLayerY;').replace('#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          { float w = fwidth(vLayerY) * 1.6; float k = clamp(1. - w / .42, 0., 1.);
            float wave = cos(vLayerY / .42 * 6.2831853);
            vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
            normal = normalize(normal + up * wave * .2 * k); }`);
      };
      return m;
    }
  }
}

/** Resolves a palette entry ("main", "#c9151e") to the colour to show. */
export function resolveColor(entry: string, colors: Record<string, string>, colorway: Colorway, finish: FinishId): THREE.Color {
  const map = COLORWAYS.find((c) => c.id === colorway)?.map;
  const c = new THREE.Color(map?.[entry] ?? colors[entry] ?? (entry.startsWith('#') ? entry : '#e6ac3d'));
  if (finish === 'gold') {
    const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    return new THREE.Color('#ffc65c').multiplyScalar(0.72 + 0.4 * Math.sqrt(l));
  }
  if (finish === 'jade') {
    const l = Math.sqrt(0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b);
    return new THREE.Color('#1f7a4c').lerp(new THREE.Color('#d8f0d2'), Math.min(1, l * 0.85));
  }
  if (finish === 'porcelain') return c.lerp(new THREE.Color('#fffaf2'), 0.05);
  return c;
}

export function geometryOf(mesh: MeshData): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(mesh.positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(mesh.normals, 3));
  g.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
  g.computeBoundingSphere();
  return g;
}

/** Averages colours along the borders between parts, which would otherwise look like saw teeth. */
function soften(out: Float32Array, { indices: I, colors: C }: MeshData) {
  const sum = new Float32Array(out.length), n = new Uint16Array(C.length), edge = new Uint8Array(C.length);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    if (C[a] !== C[b] || C[b] !== C[c]) edge[a] = edge[b] = edge[c] = 1;
    for (let k = 0; k < 3; k++) { const s = out[a * 3 + k] + out[b * 3 + k] + out[c * 3 + k]; sum[a * 3 + k] += s; sum[b * 3 + k] += s; sum[c * 3 + k] += s; }
    n[a] += 3; n[b] += 3; n[c] += 3;
  }
  for (let i = 0; i < C.length; i++) if (edge[i]) for (let k = 0; k < 3; k++) out[i * 3 + k] = sum[i * 3 + k] / n[i];
}

export function paintGeometry(g: THREE.BufferGeometry, mesh: MeshData, colors: Record<string, string>, colorway: Colorway, finish: FinishId) {
  const pal = mesh.palette.map((p) => resolveColor(p, colors, colorway, finish));
  const out = new Float32Array(mesh.colors.length * 3);
  for (let i = 0; i < mesh.colors.length; i++) {
    const c = pal[mesh.colors[i]];
    out[i * 3] = c.r; out[i * 3 + 1] = c.g; out[i * 3 + 2] = c.b;
  }
  soften(out, mesh); soften(out, mesh);
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
}
