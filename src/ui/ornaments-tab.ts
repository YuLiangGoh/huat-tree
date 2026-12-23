/** 饰 Making, finding and listing ornaments. */
import { lunarYear, animalIndex, FIRST_YEAR, LAST_YEAR } from '../culture/lunar';
import { BLESSINGS, ornamentTarget } from '../culture/luck';
import { inline, isZh, nameOf, storyOf, tr } from '../i18n';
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
  const tile = (r: Recipe) => h('button', { type: 'button', class: 'tile', title: storyOf(r), onclick: () => hangOne(r) }, thumb(r), h('span', {}, nameOf(r)), !isZh() && zh(r.zh));
  const suggestions = h('div', { class: 'grid four' }), grid = h('div', { class: 'grid' }), list = h('ul', { class: 'inventory' }), count = h('p', { class: 'note' }), empty = h('p', { class: 'note' });

  let filter: Filter = 'all';
  const filters = choice<Filter>('filter', tr('Show', '显示'), [{ id: 'all', label: tr('All', '全部') }, ...BLESSINGS.map((b) => ({ id: b.id as Filter, label: zh(b.zh), title: tr(b.name, b.zhName) })), { id: 'zodiac', label: tr('Zodiac', '生肖') }, { id: 'mine', label: tr('Yours', '我的') }], () => filter, (v) => { filter = v; paintGrid(); }, 'seg small');
  let shown = '';
  const paintGrid = () => {
    const rs = filter === 'all' ? LIBRARY : filter === 'mine' ? store.state.custom : filter === 'zodiac' ? LIBRARY.filter((r) => ZODIAC.includes(r.id as never)) : LIBRARY.filter((r) => r.blessing === filter);
    const key = filter + rs.map((r) => r.id).join(); if (key === shown) return; shown = key;
    fill(grid, rs.map(tile));
    const b = BLESSINGS.find((x) => x.id === filter);
    empty.textContent = b ? tr(`${b.zh}: these bring ${b.name}.`, `这些带来${b.zhName}。`) : filter === 'mine' && !rs.length ? tr('Ornaments you make will be kept here.', '你做的挂饰都会收在这里。') : ''; empty.hidden = !empty.textContent;
  };

  const born = h('input', { type: 'date', min: `${FIRST_YEAR}-02-20`, max: `${LAST_YEAR}-12-31` }), mine = h('div', { class: 'born' });
  const findAnimal = () => {
    const m = born.value.match(/^(\d{4})-(\d\d)-(\d\d)$/); if (!m) return fill(mine);
    const c = { y: +m[1], m: +m[2], d: +m[3] };
    if (c.y < FIRST_YEAR || c.y > LAST_YEAR) return fill(mine, h('p', { class: 'note' }, tr(`The calendar here covers ${FIRST_YEAR} to ${LAST_YEAR}.`, `这里的农历只查得到 ${FIRST_YEAR} 到 ${LAST_YEAR} 年。`)));
    const y = lunarYear(c), sign = (n: number) => LIBRARY.find((x) => x.id === ZODIAC[animalIndex(n)])!, r = sign(y), other = sign(c.y);
    fill(mine, tile(r), h('p', { class: 'note' }, y < c.y ? tr(`${r.name}, not ${other.name.toLowerCase()}: New Year ${c.y} had not arrived yet on that day.`, `属${r.zh}，不属${other.zh}：那天还没到 ${c.y} 年春节。`) : tr(`Born in the year of the ${r.name.toLowerCase()}. Hang one for yourself.`, `属${r.zh}。给自己挂一个吧。`)));
  };
  born.addEventListener('change', findAnimal);

  const el = h('div', { class: 'stack' }, make.el,
    h('section', { class: 'block' }, h('h3', {}, tr('Good on this tree', '适合这棵树')), suggestions),
    h('section', { class: 'block' }, h('h3', {}, tr('The whole box', '全部挂饰')), filters.el, empty, grid),
    h('section', { class: 'block' }, h('h3', {}, tr('Find someone’s animal', '查生肖')), h('label', { class: 'field' }, h('span', {}, tr('Date of birth', '出生日期')), born), mine),
    h('section', { class: 'block' }, h('h3', {}, tr('On the tree', '树上挂着')), count, list));

  let sug = '', inv = '';
  const sync = () => {
    const four = store.suggest(4), k = four.map((r) => r.id).join(); if (k !== sug) { sug = k; fill(suggestions, four.map(tile)); }
    if (filter === 'mine') paintGrid();
    const hung = store.state.hung, goal = ornamentTarget(store.state.heightCm);
    count.textContent = hung.length ? tr(`${hung.length} hung. A tree of ${store.state.heightCm} cm looks dressed at about ${goal}.`, `已挂 ${hung.length} 件。${store.state.heightCm} 厘米的树，挂 ${goal} 件左右最好看。`) : tr('Nothing yet. Tap anything above to hang it.', '还空着。点上面任何一个就能挂上。');
    const i = hung.map((x) => x.id + x.finish + x.colorway).join(); if (i === inv) return; inv = i;
    fill(list, hung.map((x) => { const r = store.get(x.recipe); return r && h('li', {}, h('button', { type: 'button', onclick: () => store.select(x.id) }, thumb(r, x.finish, x.colorway), h('span', {}, nameOf(r))), h('button', { type: 'button', class: 'mini', 'aria-label': tr(`Take down ${r.name}`, `取下${nameOf(r)}`), onclick: () => { store.remove(x.id); toast(tr(`Took down ${inline(r)}.`, `取下了${inline(r)}。`), { label: tr('Undo', '撤销'), run: () => store.undo() }); } }, '×')); }));
  };
  paintGrid(); sync();
  return { el, sync };
}
