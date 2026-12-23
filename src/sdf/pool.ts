/** Meshes recipes off the main thread and remembers the results. */
import { touch } from '../device';
import { glyphsFor } from './glyph';
import type { BuildOptions, MeshData, Recipe } from './types';

interface Job { id: number; send: () => void; ok: (m: MeshData) => void; no: (e: Error) => void; rank: number }

const size = Math.max(1, Math.min(touch ? 4 : 6, (navigator.hardwareConcurrency || 4) - 1));
const workers: { w: Worker; job?: Job }[] = [];
const queue: Job[] = [];
let next = 0;

function pump() {
  while (queue.length) {
    let slot = workers.find((s) => !s.job);
    if (!slot && workers.length < size) {
      const s: { w: Worker; job?: Job } = { w: new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }) };
      s.w.onmessage = (e) => {
        const job = s.job;
        s.job = undefined;
        if (job) e.data.error ? job.no(new Error(e.data.error)) : job.ok(e.data.mesh);
        pump();
      };
      s.w.onerror = (e) => { s.job?.no(new Error(e.message)); s.job = undefined; pump(); };
      workers.push(s);
      slot = s;
    }
    if (!slot) return;
    queue.sort((a, b) => b.rank - a.rank || a.id - b.id);
    slot.job = queue.shift()!;
    slot.job.send();
  }
}

/** True while shapes are still being worked out. */
export const meshing = () => queue.length > 0 || workers.some((s) => s.job);

const memo = new Map<string, Promise<MeshData>>();

/** `rank` lets what the user is looking at jump ahead of background work. */
export function mesh(recipe: Recipe, options: BuildOptions, rank = 0): Promise<MeshData> {
  const key = JSON.stringify([recipe.parts, recipe.loop, recipe.stretch, recipe.twist, recipe.colors ? Object.keys(recipe.colors)[0] : '', options]);
  const hit = memo.get(key);
  if (hit) return hit;
  const run = glyphsFor(recipe).then((glyphs) => new Promise<MeshData>((ok, no) => {
    const id = next++;
    const job: Job = { id, ok, no, rank, send: () => workers.find((s) => s.job === job)!.w.postMessage({ id, recipe, glyphs, options }) };
    queue.push(job);
    pump();
  }));
  memo.set(key, run);
  run.catch(() => memo.delete(key));
  // Print-resolution meshes are large: keep only a few.
  if (options.voxel < 0.45) for (const k of [...memo.keys()].filter((k) => k !== key && /"voxel":0\.[0-3]/.test(k)).slice(0, -2)) memo.delete(k);
  return run;
}
