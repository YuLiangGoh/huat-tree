import { describe, expect, it } from 'vitest';
import { to3MF, toSTL } from '../src/export/files';
import { byId } from '../src/recipes';
import { buildMesh, openEdges, scaleFor } from '../src/sdf/mesh';
import type { Recipe } from '../src/sdf/types';
import { fakeGlyphs } from './helpers';

const one = (parts: Recipe['parts'], more: Partial<Recipe> = {}): Recipe => ({ id: 't', name: 't', zh: '', meaning: '', blessing: 'joy', colors: { main: '#ff0000' }, parts, loop: false, ...more });

describe('geometry', () => {
  it('measures a sphere', () => {
    const m = buildMesh(one([{ shape: 'sphere', r: 20 }]), {}, { voxel: 0.8, analyze: true });
    expect(m.report!.volumeMm3 / ((4 / 3) * Math.PI * 8000)).toBeCloseTo(1, 2);
    expect(m.report!.areaMm2 / (4 * Math.PI * 400)).toBeCloseTo(1, 2);
    expect(m.report!.watertight).toBe(true);
  });
  it('points faces outward', () => {
    const m = buildMesh(one([{ shape: 'box', size: [20, 30, 10] }]), {}, { voxel: 1, analyze: true });
    expect(m.report!.volumeMm3).toBeGreaterThan(5700);
    expect(m.report!.size.map(Math.round)).toEqual([20, 30, 10]);
  });
  it('spots loose pieces', () => {
    const m = buildMesh(one([{ shape: 'sphere', r: 8, at: [-15, 0, 0] }, { shape: 'sphere', r: 8, at: [15, 0, 0] }]), {}, { voxel: 1, analyze: true });
    expect(m.report!.solids).toBe(2);
  });
  it('spots a hole in a surface', () => {
    const m = buildMesh(one([{ shape: 'sphere', r: 8 }]), {}, { voxel: 1 });
    expect(openEdges(m.indices, m.positions.length / 3)).toBe(0);
    expect(openEdges(m.indices.slice(3), m.positions.length / 3)).toBe(3);
  });
  it('hollows a shape and leaves a hole for the light', () => {
    const solid = buildMesh(one([{ shape: 'sphere', r: 20 }]), {}, { voxel: 0.8, analyze: true }).report!;
    const shell = buildMesh(one([{ shape: 'sphere', r: 20 }]), {}, { voxel: 0.8, analyze: true, hollow: true }).report!;
    expect(shell.watertight).toBe(true);
    expect(shell.solids).toBe(1);
    expect(shell.volumeMm3).toBeLessThan(solid.volumeMm3 * 0.3);
  });
  it('gives a round ornament a foot to stand on', () => {
    const r = one([{ shape: 'sphere', r: 25 }]);
    expect(buildMesh(r, {}, { voxel: 0.8, analyze: true, flatBase: true }).report!.baseAreaMm2).toBeGreaterThan(100);
  });
});

describe('files', () => {
  const m = buildMesh(one([{ shape: 'sphere', r: 10 }]), {}, { voxel: 1 });
  it('writes a binary STL that sits on the bed', () => {
    const f = toSTL(m), v = new DataView(f.buffer);
    expect(v.getUint32(80, true)).toBe(m.indices.length / 3);
    expect(f.length).toBe(84 + (m.indices.length / 3) * 50);
    expect(new TextDecoder().decode(f.slice(0, 5))).not.toBe('solid');
    let low = Infinity; for (let t = 0; t < m.indices.length / 3; t++) for (let k = 0; k < 3; k++) low = Math.min(low, v.getFloat32(84 + t * 50 + 12 + k * 12 + 8, true));
    expect(low).toBeCloseTo(0, 4);
  });
  it('writes a 3MF zip', () => expect([...to3MF(m, 'Test & <co>', ['#ff0000']).slice(0, 2)]).toEqual([0x50, 0x4b]));
});

describe('printed size', () => {
  it('hits the height you ask for, loop included', () => {
    for (const id of ['ingot', 'angpow', 'lion', 'koi', 'plum', 'dragon']) for (const mm of [40, 74, 120]) {
      const r = byId.get(id)!, g = fakeGlyphs(r), p = buildMesh(r, g, { voxel: 0.95 }), m = buildMesh(r, g, { voxel: 1.1, scale: scaleFor(mm, p, true), analyze: true });
      expect(Math.abs(m.report!.size[1] - mm), `${id} at ${mm}`).toBeLessThan(0.7);
    }
  });
});
