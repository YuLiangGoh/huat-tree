/** Everything about one hung ornament: look, size, printability, files. */
import { BLESSINGS } from '../culture/luck';
import { estimate, printChecks, save, to3MF, toSTL } from '../export/files';
import { COLORWAYS, FINISHES, resolveColor, type Colorway, type FinishId } from '../scene/materials';
import type { Stage } from '../scene/stage';
import { scaleFor } from '../sdf/mesh';
import { mesh } from '../sdf/pool';
import type { MeshData, Recipe } from '../sdf/types';
import type { Hung } from '../state';
import { button, choice, fill, h, icon, slider, toast, toggle, zh } from './dom';
import type { Store } from './store';

const hours = (m: number) => { const q = Math.max(5, Math.round(m / 5) * 5); return q < 60 ? `${q} min` : `${Math.floor(q / 60)} h${q % 60 ? ` ${q % 60} min` : ''}`; };
export const slug = (r: Recipe) => r.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'ornament';

/** The mesh a printer gets: true size, with the options the card offers. */
export async function printMesh(r: Recipe, x: Hung, fine: boolean): Promise<MeshData> {
  const p = await mesh(r, { voxel: 0.95 }, 3); let scale = scaleFor(x.mm, p, r.loop !== false);
  // Slicing the bottom flat costs height, so start a little bigger.
  if (x.flatBase) { const q = await mesh(r, { voxel: 0.95, scale, flatBase: true }, 3); scale *= x.mm / (q.max[1] - q.min[1]); }
  const voxel = fine ? Math.max(0.32, x.mm / 195) : Math.max(0.45, x.mm / 130);
  return mesh(r, { voxel, scale, flatBase: x.flatBase, hollow: x.hollow, analyze: true }, 4);
}

export function card(store: Store, stage: Stage, id: string, notes: string[], close: () => void) {
  const now = () => store.find(id)!, recipe = () => store.get(now().recipe)!;
  const r = recipe(), b = BLESSINGS.find((q) => q.id === r.blessing)!;
  let current: MeshData | null = null, want = '', timer = 0, alive = true;

  const size = slider('Printed height', { min: 25, max: 140, step: 1, get: () => now().mm, set: (mm) => store.edit(id, { mm }, 'mm'), show: (v) => `${v} mm` });
  const finish = choice<FinishId>('finish', 'Finish', FINISHES.map((f) => ({ id: f.id, label: [zh(f.zh), h('small', {}, f.name)], title: f.note })), () => now().finish, (v) => store.edit(id, { finish: v }), 'swatches finish');
  const color = choice<Colorway>('colorway', 'Colours', COLORWAYS.map((c) => ({ id: c.id, label: [h('i', { class: 'dot', vars: { '--a': c.id === 'original' ? r.colors[Object.keys(r.colors)[0]] : c.swatch[0], '--b': c.id === 'original' ? r.colors.trim ?? Object.values(r.colors)[1] ?? c.swatch[1] : c.swatch[1] } }), h('small', {}, c.name)] })), () => now().colorway, (v) => store.edit(id, { colorway: v }), 'swatches');
  const flat = toggle('Flat base', 'Slices the bottom so it stands on the bed', () => now().flatBase, (v) => store.edit(id, { flatBase: v }));
  const hollow = toggle('Hollow for a light', 'Thin shell, wired through a 7 mm hole in the back', () => now().hollow, (v) => store.edit(id, { hollow: v }));

  const score = h('b', {}, '–'), meter = h('div', { class: 'ready', role: 'img' }, score, h('span', {}, 'of 100')), facts = h('p', { class: 'facts' }), checks = h('ul', { class: 'checks' });
  const look = h('button', { type: 'button', class: 'btn', onclick: () => inspect(!stage.inspecting) }), watch = h('button', { type: 'button', class: 'btn', onclick: () => { inspect(true); replay = true; if (current && !want.startsWith('?')) start(); } }, icon('print'), 'Watch it print');
  let replay = false;
  const start = () => { replay = false; stage.bench.replay(); document.body.classList.add('printing'); };
  const onBench = () => {
    if (!current) return;
    stage.bench.show(current, recipe(), now().finish, now().colorway); if (replay) start();
    // Swap in the print-quality mesh once it is ready.
    const key = want; void printMesh(recipe(), now(), true).then((m) => { if (alive && stage.inspecting && key === want) stage.bench.show(m, recipe(), now().finish, now().colorway); }).catch(() => {});
  };
  const inspect = (on: boolean) => {
    stage.inspecting = on; document.body.classList.toggle('bench', on);
    fill(look, icon(on ? 'left' : 'look'), on ? 'Back to the tree' : 'Look closer');
    if (on) onBench(); else { stage.bench.finishNow(); replay = false; }
  };
  fill(look, icon('look'), 'Look closer');

  const measure = async () => {
    const x = now(), key = [x.recipe, x.mm, x.flatBase, x.hollow].join(); if (key === want) return; want = key; meter.classList.add('busy');
    const m = await printMesh(recipe(), x, false); if (!alive || want !== key) return;
    current = m; const p = m.report!, c = printChecks(p, x.flatBase), e = estimate(p);
    meter.classList.remove('busy'); score.textContent = String(c.score); meter.setAttribute('aria-label', `Print-ready score: ${c.score} out of 100`); meter.style.setProperty('--at', `${c.score}%`);
    facts.textContent = `${p.size.map((v) => Math.round(v)).join(' × ')} mm. About ${Math.max(1, Math.round(e.grams))} g of filament and ${hours(e.minutes)}.`;
    fill(checks, c.checks.map((q) => h('li', { class: q.ok ? 'ok' : 'no' }, h('b', {}, h('span', { class: 'sr' }, q.ok ? 'Pass: ' : 'Watch out: '), q.label), h('small', {}, q.detail))));
    if (x.hollow && !m.hollow) { store.edit(id, { hollow: false }); toast('Too slim to hollow out. Try printing it bigger.'); }
    if (stage.inspecting) onBench();
  };
  const download = async (kind: 'stl' | '3mf', el: HTMLButtonElement) => {
    el.disabled = true; const x = now(), q = recipe();
    try {
      const m = await printMesh(q, x, true), name = `${slug(q)}-${x.mm}mm`;
      if (kind === 'stl') save(toSTL(m, q.name), `${name}.stl`, 'model/stl');
      else save(to3MF(m, q.name, m.palette.map((p) => `#${resolveColor(p, q.colors, x.colorway, x.finish === 'gold' || x.finish === 'jade' ? x.finish : 'lacquer').getHexString()}`)), `${name}.3mf`, 'model/3mf');
      toast(`Saved ${name}.${kind}, ${m.report!.triangles.toLocaleString('en')} triangles.`);
    } catch (e) { toast(`Could not build that file: ${(e as Error).message}`); } finally { el.disabled = false; }
  };
  const nudge = (dt: number, da: number) => { const x = now(); store.edit(id, { t: Math.min(0.95, Math.max(0, x.t + dt)), a: x.a + da }, 'move'); stage.select(id); };

  const back = h('button', { type: 'button', class: 'back', onclick: close }, icon('left'), 'All ornaments');
  const el = h('div', { class: 'card stack' }, back,
    h('header', {}, h('div', {}, h('h2', {}, r.name), h('p', {}, r.meaning)), h('span', { class: `glyph g${Math.min(4, [...r.zh].length)}`, lang: 'zh' }, r.zh)),
    notes.length > 0 && h('ul', { class: 'notes' }, notes.map((n) => h('li', {}, n))),
    h('p', { class: 'bless' }, zh(b.zh), ` Brings ${b.name}`),
    h('div', { class: 'pair' }, look, watch),
    finish.el, color.el, size.el,
    h('section', { class: 'print block' }, h('h3', {}, 'Ready to print?'), h('div', { class: 'verdict' }, meter, h('div', {}, facts)), checks, h('div', { class: 'pair' }, flat.el, hollow.el),
      h('div', { class: 'pair' }, h('button', { type: 'button', class: 'btn solid', onclick: (e: Event) => void download('stl', e.currentTarget as HTMLButtonElement) }, icon('save'), 'STL'), h('button', { type: 'button', class: 'btn solid', onclick: (e: Event) => void download('3mf', e.currentTarget as HTMLButtonElement) }, icon('save'), '3MF, in colour'))),
    h('section', { class: 'block' }, h('h3', {}, 'Where it hangs'), h('p', { class: 'note' }, 'Drag it on the tree, or nudge it here.'),
      h('div', { class: 'pad' }, ([['left', 'Move left', 0, -0.2], ['up', 'Move up', 0.05, 0], ['down', 'Move down', -0.05, 0], ['right', 'Move right', 0, 0.2]] as const).map(([i, label, dt, da]) => h('button', { type: 'button', class: 'btn', 'aria-label': label, onclick: () => nudge(dt, da) }, icon(i))))),
    h('div', { class: 'pair' },
      button([icon('copy'), 'Hang another'], () => { const x = now(), n = store.add(x.recipe, { finish: x.finish, colorway: x.colorway, mm: x.mm, flatBase: x.flatBase, hollow: x.hollow }); store.select(n.id); toast(`${store.state.hung.length} on the tree now.`); }, { class: 'btn' }),
      button([icon('bin'), 'Take it down'], () => { store.remove(id); toast(`Took down ${r.name.toLowerCase()}.`, { label: 'Undo', run: () => store.undo() }); }, { class: 'btn' })));

  let look0 = '';
  const sync = () => {
    if (!store.find(id)) return;
    size.sync(); finish.sync(); color.sync(); flat.sync(); hollow.sync();
    clearTimeout(timer); timer = window.setTimeout(() => void measure(), current ? 180 : 0);
    const l = now().finish + now().colorway; if (l !== look0) { look0 = l; if (stage.inspecting) onBench(); }
  };
  sync();
  return { el, sync, focus: () => back.focus({ preventScroll: true }), dispose: () => { alive = false; clearTimeout(timer); inspect(false); } };
}
