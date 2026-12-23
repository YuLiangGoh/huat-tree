import { describe, expect, it } from 'vitest';
import { LIBRARY, plaque } from '../src/recipes';
import { buildMesh } from '../src/sdf/mesh';
import { validateRecipe } from '../src/sdf/validate';
import { glyphKey, type GlyphMap, type Part, type Recipe } from '../src/sdf/types';
/** Node has no canvas, so letters become plain bars of the right size. */
export function fakeGlyphs(r: Pick<Recipe, 'parts'>): GlyphMap {
  const out: GlyphMap = {};
  const walk = (ps: Part[]) => ps.forEach((p) => {
    if (p.parts) walk(p.parts);
    if (p.shape !== 'text') return;
    const n = [...p.text!].length, h = 48, w = Math.round(h * (0.2 + n)), data = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data[y * w + x] = Math.max(Math.abs(x - w / 2) - w / 2 + 6, Math.min(Math.abs(y - 16), Math.abs(y - 32)) - 4) / h;
    out[glyphKey(p.text!, p.font)] = { w, h, aspect: w / h, data };
  });
  walk(r.parts);
  return out;
}

/** The library is split over several files so they can run side by side. */
export function checkLibrary(shard: number, of: number) {
  const all = [...LIBRARY, plaque('吴'), plaque('恭喜发财')];
  describe(`library, part ${shard + 1} of ${of}`, () => {
    for (const r of all.filter((_, i) => i % of === shard))
      it(`${r.name} is one watertight piece`, () => {
        const v = validateRecipe(JSON.parse(JSON.stringify(r)));
        expect(v.errors).toEqual([]);
        const m = buildMesh(v.recipe!, fakeGlyphs(r), { voxel: 0.7, analyze: true });
        expect(m.report!.watertight).toBe(true);
        expect(m.report!.solids).toBe(1);
        expect(m.report!.size[1]).toBeGreaterThan(25);
        expect(m.report!.size[1]).toBeLessThan(90);
      });
    for (const r of all.filter((_, i) => i % of === shard))
      it(`${r.name} survives being hollowed and flattened`, () => {
        const m = buildMesh(r, fakeGlyphs(r), { voxel: 0.8, hollow: true, flatBase: true, analyze: true });
        expect(m.report!.watertight).toBe(true);
        expect([m.report!.solids, m.hollow]).toEqual([1, m.hollow]);
      });
  });
}
