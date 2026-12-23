/** 饰 Making, finding and listing ornaments. */
import { lunarYear, animalIndex, FIRST_YEAR, LAST_YEAR } from '../culture/lunar';
import { BLESSINGS, ornamentTarget } from '../culture/luck';
import { LIBRARY } from '../recipes';
import { ZODIAC } from '../recipes/zodiac';
import type { Recipe } from '../sdf/types';
import { choice, fill, h, toast, zh } from './dom';
import { maker } from './make';
import type { Store } from './store';
import { thumb } from './thumbs';

type Filter = 'all' | (typeof BLESSINGS)[number]['id'] | 'zodiac' | 'mine';

export function ornamentsTab(store: Store, made: (id: string, notes: string[]) => void) {
  const make = maker(store, made);
  const hangOne = (r: Recipe) => { const n = store.add(r.id); store.select(n.id); };
  const tile = (r: Recipe) => h('button', { type: 'button', class: 'tile', title: r.meaning, onclick: () => hangOne(r) }, thumb(r), h('span', {}, r.name), zh(r.zh));
  const suggestions = h('div', { class: 'grid four' }), grid = h('div', { class: 'grid' }), list = h('ul', { class: 'inventory' }), count = h('p', { class: 'note' }), empty = h('p', { class: 'note' });

  let filter: Filter = 'all';
  const filters = choice<Filter>('filter', 'Show', [{ id: 'all', label: 'All' }, ...BLESSINGS.map((b) => ({ id: b.id as Filter, label: zh(b.zh), title: b.name })), { id: 'zodiac', label: 'Zodiac' }, { id: 'mine', label: 'Yours' }], () => filter, (v) => { filter = v; paintGrid(); }, 'seg small');
  let shown = '';
  const paintGrid = () => {
    const rs = filter === 'all' ? LIBRARY : filter === 'mine' ? store.state.custom : filter === 'zodiac' ? LIBRARY.filter((r) => ZODIAC.includes(r.id as never)) : LIBRARY.filter((r) => r.blessing === filter);
    const key = filter + rs.map((r) => r.id).join(); if (key === shown) return; shown = key;
    fill(grid, rs.map(tile));
    const b = BLESSINGS.find((x) => x.id === filter);
    empty.textContent = b ? `${b.zh}: these bring ${b.name}.` : filter === 'mine' && !rs.length ? 'Ornaments you make will be kept here.' : ''; empty.hidden = !empty.textContent;
  };

  const born = h('input', { type: 'date', min: `${FIRST_YEAR}-02-20`, max: `${LAST_YEAR}-12-31` }), mine = h('div', { class: 'born' });
  const findAnimal = () => {
    const m = born.value.match(/^(\d{4})-(\d\d)-(\d\d)$/); if (!m) return fill(mine);
    const c = { y: +m[1], m: +m[2], d: +m[3] };
    if (c.y < FIRST_YEAR || c.y > LAST_YEAR) return fill(mine, h('p', { class: 'note' }, `The calendar here covers ${FIRST_YEAR} to ${LAST_YEAR}.`));
    const y = lunarYear(c), r = LIBRARY.find((x) => x.id === ZODIAC[animalIndex(y)])!;
    fill(mine, tile(r), h('p', { class: 'note' }, y < c.y ? `${r.name}, not ${LIBRARY.find((x) => x.id === ZODIAC[animalIndex(c.y)])!.name.toLowerCase()}: New Year ${c.y} had not arrived yet on that day.` : `Born in the year of the ${r.name.toLowerCase()}. Hang one for yourself.`));
  };
  born.addEventListener('change', findAnimal);

  const el = h('div', { class: 'stack' }, make.el,
    h('section', { class: 'block' }, h('h3', {}, 'Good on this tree'), suggestions),
    h('section', { class: 'block' }, h('h3', {}, 'The whole box'), filters.el, empty, grid),
    h('section', { class: 'block' }, h('h3', {}, 'Find someone’s animal'), h('label', { class: 'field' }, h('span', {}, 'Date of birth'), born), mine),
    h('section', { class: 'block' }, h('h3', {}, 'On the tree'), count, list));

  let sug = '', inv = '';
  const sync = () => {
    const four = store.suggest(4), k = four.map((r) => r.id).join(); if (k !== sug) { sug = k; fill(suggestions, four.map(tile)); }
    if (filter === 'mine') paintGrid();
    const hung = store.state.hung, goal = ornamentTarget(store.state.heightCm);
    count.textContent = hung.length ? `${hung.length} hung. A tree of ${store.state.heightCm} cm looks dressed at about ${goal}.` : 'Nothing yet. Tap anything above to hang it.';
    const i = hung.map((x) => x.id + x.finish + x.colorway).join(); if (i === inv) return; inv = i;
    fill(list, hung.map((x) => { const r = store.get(x.recipe); return r && h('li', {}, h('button', { type: 'button', onclick: () => store.select(x.id) }, thumb(r, x.finish, x.colorway), h('span', {}, r.name)), h('button', { type: 'button', class: 'mini', 'aria-label': `Take down ${r.name}`, onclick: () => { store.remove(x.id); toast(`Took down ${r.name.toLowerCase()}.`, { label: 'Undo', run: () => store.undo() }); } }, '×')); }));
  };
  paintGrid(); sync();
  return { el, sync };
}
