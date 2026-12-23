import { buildMesh } from './mesh';
import type { BuildOptions, GlyphMap, Recipe } from './types';

self.onmessage = (e: MessageEvent<{ id: number; recipe: Recipe; glyphs: GlyphMap; options: BuildOptions }>) => {
  const { id, recipe, glyphs, options } = e.data;
  try {
    const mesh = buildMesh(recipe, glyphs, options);
    (self as unknown as Worker).postMessage({ id, mesh }, [mesh.positions, mesh.normals, mesh.indices, mesh.colors, mesh.triColors].map((a) => a.buffer));
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String(err) });
  }
};
