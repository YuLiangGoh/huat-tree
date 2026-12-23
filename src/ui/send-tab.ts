/** 礼 Giving the tree away: a link, a postcard, or a box of files to print. */
import { strToU8, zipSync } from 'fflate';
import { estimate, printChecks, save, toSTL } from '../export/files';
import type { Stage } from '../scene/stage';
import { encode, type Greeting } from '../state';
import { printMesh, slug } from './card';
import { fill, h, icon, toast, zh } from './dom';
import { postcard } from './postcard';
import { thisYear, type Store } from './store';

export const linkFor = (store: Store) => `${location.origin}${location.pathname}#t=${encode(store.state)}`;

export function sendTab(store: Store, stage: Stage, preview: () => void) {
  const g = () => store.state.greeting;
  const field = (k: keyof Greeting, label: string, max: number, placeholder: string) => {
    const el = k === 'msg' ? h('textarea', { rows: 3, maxLength: max, placeholder }) : h('input', { type: 'text', maxLength: max, placeholder, autocomplete: 'off' });
    el.addEventListener('input', () => store.commit({ greeting: { ...g(), [k]: el.value } }, k));
    return { k, el, row: h('label', { class: 'field' }, h('span', {}, label), el) };
  };
  const fields = [field('to', 'To', 40, 'Ah Ma'), field('from', 'From', 40, 'Your name'), field('msg', 'Message', 240, `恭喜发财! Happy Year of the ${thisYear().name}.`)];

  const copy = h('button', { type: 'button', class: 'btn solid', onclick: async () => {
    const url = linkFor(store);
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: 'A New Year tree for you', url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast('Link copied. It opens as a red packet.'); } catch { fill(fallback, h('label', { class: 'field' }, h('span', {}, 'Copy this link'), h('input', { type: 'text', readOnly: true, value: url, onfocus: (e: Event) => (e.target as HTMLInputElement).select() }))); }
  } }, icon('link'), 'Copy the link'), fallback = h('div', {});
  const pic = h('button', { type: 'button', class: 'btn', onclick: async () => { pic.disabled = true; try { save(await postcard(store, stage), 'huat-tree.png', 'image/png'); toast('Postcard saved.'); } finally { pic.disabled = false; } } }, icon('image'), 'Save a postcard');

  const progress = h('p', { class: 'note', role: 'status' }), facts = h('p', { class: 'note' });
  const box = h('button', { type: 'button', class: 'btn solid', onclick: async () => {
    const { hung } = store.state; if (!hung.length) return void (progress.textContent = 'Hang something first.');
    box.disabled = true;
    try {
      // Identical ornaments share one file; the list says how many of each to print.
      const kinds = new Map<string, typeof hung>(); for (const x of hung) { const k = [x.recipe, x.mm, x.flatBase, x.hollow].join(); kinds.set(k, [...(kinds.get(k) ?? []), x]); }
      const files: Record<string, Uint8Array> = {}, lines: string[] = [], todo = [...kinds.values()]; let grams = 0, minutes = 0, i = 0;
      const next = async (): Promise<void> => {
        const same = todo.shift(); if (!same) return;
        const x = same[0], r = store.get(x.recipe); if (!r) return next();
        const m = await printMesh(r, x, true); progress.textContent = `Built ${++i} of ${kinds.size}…`;
        const e = estimate(m.report!), c = printChecks(m.report!, x.flatBase); let name = `${slug(r)}-${x.mm}mm${x.hollow ? '-hollow' : ''}`; while (files[`${name}.stl`]) name += '-b';
        files[`${name}.stl`] = toSTL(m, r.name); grams += e.grams * same.length; minutes += e.minutes * same.length;
        lines.push(`${same.length} x ${name}.stl   ready ${c.score}/100   ${Math.round(e.grams)} g each${c.checks.filter((q) => !q.ok).map((q) => `\n      ${q.label}: ${q.detail}`).join('')}`);
        return next();
      };
      // Four at a time keeps memory in check.
      await Promise.all([next(), next(), next(), next()]);
      files['PRINT-LIST.txt'] = strToU8(`Huat Tree print list\n${hung.length} ornaments, about ${Math.round(grams)} g of filament and ${Math.round(minutes / 60)} hours in total.\nEstimates assume PLA, 0.2 mm layers, 2 walls, 15% infill. Your slicer knows better.\n\n${lines.join('\n')}\n`);
      progress.textContent = 'Packing…'; await new Promise((ok) => setTimeout(ok, 30));
      save(zipSync(files, { level: 5 }), 'huat-tree-ornaments.zip', 'application/zip'); progress.textContent = `Saved ${kinds.size} models for ${hung.length} ornaments, about ${Math.round(grams)} g and ${Math.round(minutes / 60)} hours of printing.`;
    } catch (e) { progress.textContent = `Could not finish the box: ${(e as Error).message}`; } finally { box.disabled = false; }
  } }, icon('save'), 'Download every ornament');

  const el = h('div', { class: 'stack' },
    h('section', { class: 'block' }, h('h3', {}, 'Send it as a red packet ', zh('红包')), h('div', { class: 'pair' }, fields[0].row, fields[1].row), fields[2].row, copy, fallback,
      h('p', { class: 'note' }, 'The whole tree and your message are packed into the link itself. Nothing is uploaded, and anyone with the link can read it.'),
      h('div', { class: 'pair' }, h('button', { type: 'button', class: 'btn', onclick: preview }, icon('mail'), 'See how it opens'), pic)),
    h('section', { class: 'block' }, h('h3', {}, 'Print the whole tree'), facts, box, progress));
  const sync = () => {
    for (const f of fields) if (document.activeElement !== f.el && f.el.value !== g()[f.k]) f.el.value = g()[f.k];
    const kinds = new Set(store.state.hung.map((x) => x.recipe)).size; facts.textContent = `One zip with an STL for each of the ${kinds} designs on the tree, at the sizes you set, and a list of how many to print.`;
  };
  sync();
  return { el, sync };
}
