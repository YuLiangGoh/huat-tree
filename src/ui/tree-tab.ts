/** 树 The tree itself: species, height, lights, couplets. */
import { lights, type sound } from '../culture/luck';
import type { LightTint, Species } from '../scene/tree';
import { COUPLETS, type Density } from '../state';
import { LIBRARY } from '../recipes';
import { button, choice, fill, h, slider, toast, zh } from './dom';
import { thisYear, type Store } from './store';

export type Sound = ReturnType<typeof sound>;
const SPECIES: { id: Species; zh: string; name: string; why: string }[] = [
  { id: 'kumquat', zh: '金桔', name: 'Kumquat', why: 'Gold fruit, and 桔 sounds like luck' },
  { id: 'peach', zh: '桃花', name: 'Peach blossom', why: 'Romance and a fresh start' },
  { id: 'willow', zh: '银柳', name: 'Pussy willow', why: 'Its name sounds like silver flowing in' },
];

export function treeTab(store: Store) {
  const s = () => store.state;
  const species = choice<Species>('species', 'Tree', SPECIES.map((x) => ({ id: x.id, label: [zh(x.zh, 'brush'), h('b', {}, x.name), h('small', {}, x.why)] })), () => s().species, (v) => store.commit({ species: v }), 'cards');
  const height = slider('Height', { min: 40, max: 240, step: 5, get: () => s().heightCm, set: (v) => store.commit({ heightCm: v }, 'height'), show: (v) => `${v} cm` });
  const density = choice<Density>('density', 'How bright', [{ id: 'quiet', label: 'Quiet' }, { id: 'classic', label: 'Classic' }, { id: 'huat', label: 'Full huat' }], () => s().density, (v) => store.commit({ density: v }));
  const tint = choice<LightTint>('tint', 'Light colour', [{ id: 'warm', label: 'Warm' }, { id: 'red', label: 'Red' }, { id: 'festive', label: 'Mixed' }], () => s().tint, (v) => store.commit({ tint: v }));
  const sum = h('div', { class: 'sum' });

  const inputs = (['First line, on the right', 'Second line, on the left', 'Across the top'] as const).map((label, i) => {
    const el = h('input', { type: 'text', lang: 'zh', maxLength: i === 2 ? 6 : 11, 'aria-label': label, class: 'brush', oninput: () => { const c = [...s().couplet] as [string, string, string]; c[i] = el.value.trim(); store.commit({ couplet: c }, `couplet${i}`); } });
    return { el, label };
  });
  const verse = h('p', { class: 'note' });
  const presets = h('div', { class: 'chips' }, COUPLETS.map((c) => button(zh(c.lines[2]), () => store.commit({ couplet: [...c.lines] }), { class: 'chip', title: c.en })));

  const y = thisYear(), order = [y.id, 'ingot', 'lion', 'fu', 'coin'], top = LIBRARY.filter((r) => order.includes(r.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const topper = h('select', { onchange: () => store.commit({ topper: topper.value || null }) },
    h('option', { value: '' }, 'Nothing'), h('optgroup', { label: 'Suggested' }, top.map((r) => h('option', { value: r.id }, `${r.name} ${r.zh}`))), h('optgroup', { label: 'Everything else' }, LIBRARY.filter((r) => !order.includes(r.id)).map((r) => h('option', { value: r.id }, `${r.name} ${r.zh}`))));

  const el = h('div', { class: 'stack' }, species.el, height.el,
    h('div', { class: 'pair' }, density.el, tint.el), sum,
    h('label', { class: 'field' }, h('span', {}, 'On top of the tree'), topper),
    h('section', { class: 'block' }, h('h3', {}, 'Door couplet ', zh('春联')), presets, h('div', { class: 'couplet' }, inputs.map((i) => h('label', {}, h('span', {}, i.label), i.el))), verse),
    h('div', { class: 'pair' },
      button('Fill the tree for me', () => { const n = store.fillUp(); toast(`Hung ${n} more. ${store.state.hung.length} in all.`, { label: 'Undo', run: () => store.undo() }); }, { class: 'btn solid' }),
      button('Start with a bare tree', () => { store.select(null); store.commit({ hung: [] }); toast('Took everything down.', { label: 'Undo', run: () => store.undo() }); }, { class: 'btn' })));

  const sync = () => {
    species.sync(); height.sync(); density.sync(); tint.sync();
    const l = lights(s().heightCm, s().density);
    fill(sum, h('p', { class: 'total' }, h('b', {}, String(l.count)), ' lights'), h('p', {}, zh(l.sound[0]), `, “${l.sound[1]}”. `, l.need === l.count ? 'Exactly what the height needs.' : `The height needs ${l.need}, rounded up to a lucky number.`),
      h('p', {}, `${l.strings} string${l.strings === 1 ? '' : 's'} of 100${l.skipped ? ', skipping 4 because it sounds like death' : ''}. About ${l.wireM} m of wire.`));
    if (topper.value !== (s().topper ?? '')) topper.value = s().topper ?? '';
    inputs.forEach((i, n) => { if (i.el.value !== s().couplet[n] && document.activeElement !== i.el) i.el.value = s().couplet[n]; });
    const hit = COUPLETS.find((c) => c.lines.every((l2, n) => l2 === s().couplet[n])), [a, b] = s().couplet.map((c) => [...c].length);
    verse.textContent = hit ? hit.en : a !== b ? `The two long lines should match: ${a} and ${b} characters now.` : 'Your own words. The fireworks will spell the top line.';
  };
  sync();
  return { el, sync };
}
