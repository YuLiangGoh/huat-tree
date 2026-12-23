/** 树 The tree itself: species, height, lights, couplets. */
import { lights, type sound } from '../culture/luck';
import type { LightTint, Species } from '../scene/tree';
import { COUPLETS, type Density } from '../state';
import { isZh, nameOf, tr } from '../i18n';
import { LIBRARY } from '../recipes';
import type { Recipe } from '../sdf/types';
import { button, choice, fill, h, slider, toast, zh, type Child } from './dom';
import { thisYear, type Store } from './store';

export type Sound = ReturnType<typeof sound>;
const SPECIES: { id: Species; zh: string; name: string; why: string; zhWhy: string }[] = [
  { id: 'kumquat', zh: '金桔', name: 'Kumquat', why: 'Gold fruit, and 桔 sounds like luck', zhWhy: '满树金果，“桔”通“吉”' },
  { id: 'peach', zh: '桃花', name: 'Peach blossom', why: 'Romance and a fresh start', zhWhy: '招桃花，开新运' },
  { id: 'willow', zh: '银柳', name: 'Pussy willow', why: 'Its name sounds like silver flowing in', zhWhy: '音近“银留”，留住银子' },
];

const full = (r: Recipe) => tr(`${r.name} ${r.zh}`, nameOf(r));

export function treeTab(store: Store) {
  const s = () => store.state;
  const species = choice<Species>('species', tr('Tree', '年树'), SPECIES.map((x) => ({ id: x.id, label: [zh(x.zh, 'brush'), !isZh() && h('b', {}, x.name), h('small', {}, tr(x.why, x.zhWhy))] })), () => s().species, (v) => store.commit({ species: v }), 'cards');
  const height = slider(tr('Height', '高度'), { min: 40, max: 240, step: 5, get: () => s().heightCm, set: (v) => store.commit({ heightCm: v }, 'height'), show: (v) => tr(`${v} cm`, `${v} 厘米`) });
  const density = choice<Density>('density', tr('How bright', '亮度'), [{ id: 'quiet', label: tr('Quiet', '素雅') }, { id: 'classic', label: tr('Classic', '经典') }, { id: 'huat', label: tr('Full huat', '旺爆') }], () => s().density, (v) => store.commit({ density: v }));
  const tint = choice<LightTint>('tint', tr('Light colour', '灯色'), [{ id: 'warm', label: tr('Warm', '暖黄') }, { id: 'red', label: tr('Red', '大红') }, { id: 'festive', label: tr('Mixed', '彩色') }], () => s().tint, (v) => store.commit({ tint: v }));
  const sum = h('div', { class: 'sum' });

  const inputs = tr(['First line, on the right', 'Second line, on the left', 'Across the top'], ['上联（贴右边）', '下联（贴左边）', '横批']).map((label, i) => {
    const el = h('input', { type: 'text', lang: 'zh', maxLength: i === 2 ? 6 : 11, 'aria-label': label, class: 'brush', oninput: () => { const c = [...s().couplet] as [string, string, string]; c[i] = el.value.trim(); store.commit({ couplet: c }, `couplet${i}`); } });
    return { el, label };
  });
  const verse = h('p', { class: 'note' });
  const presets = h('div', { class: 'chips' }, COUPLETS.map((c) => button(zh(c.lines[2]), () => store.commit({ couplet: [...c.lines] }), { class: 'chip', title: tr(c.en, c.lines.join('，')) })));

  const y = thisYear(), order = [y.id, 'ingot', 'lion', 'fu', 'coin'], top = LIBRARY.filter((r) => order.includes(r.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const topper = h('select', { onchange: () => store.commit({ topper: topper.value || null }) },
    h('option', { value: '' }, tr('Nothing', '不放')), h('optgroup', { label: tr('Suggested', '推荐') }, top.map((r) => h('option', { value: r.id }, full(r)))), h('optgroup', { label: tr('Everything else', '其他') }, LIBRARY.filter((r) => !order.includes(r.id)).map((r) => h('option', { value: r.id }, full(r)))));

  const el = h('div', { class: 'stack' }, species.el, height.el,
    h('div', { class: 'pair' }, density.el, tint.el), sum,
    h('label', { class: 'field' }, h('span', {}, tr('On top of the tree', '树顶放什么')), topper),
    h('section', { class: 'block' }, h('h3', {}, tr<Child[]>(['Door couplet ', zh('春联')], ['春联'])), presets, h('div', { class: 'couplet' }, inputs.map((i) => h('label', {}, h('span', {}, i.label), i.el))), verse),
    h('div', { class: 'pair' },
      button(tr('Fill the tree for me', '帮我挂满'), () => { const n = store.fillUp(); toast(tr(`Hung ${n} more. ${store.state.hung.length} in all.`, `又挂了 ${n} 件，一共 ${store.state.hung.length} 件。`), { label: tr('Undo', '撤销'), run: () => store.undo() }); }, { class: 'btn solid' }),
      button(tr('Start with a bare tree', '从空树开始'), () => { store.select(null); store.commit({ hung: [] }); toast(tr('Took everything down.', '全部取下来了。'), { label: tr('Undo', '撤销'), run: () => store.undo() }); }, { class: 'btn' })));

  const sync = () => {
    species.sync(); height.sync(); density.sync(); tint.sync();
    const l = lights(s().heightCm, s().density);
    fill(sum, h('p', { class: 'total' }, h('b', {}, String(l.count)), tr(' lights', ' 颗灯')), h('p', {}, tr<Child[]>([zh(l.sound[0]), `, “${l.sound[1]}”. `], [l.sound[0] === '发' ? '尾数是 8，图个“发”字。' : `谐音“${l.sound[0]}”。`]), l.need === l.count ? tr('Exactly what the height needs.', '正好是这个高度需要的数量。') : tr(`The height needs ${l.need}, rounded up to a lucky number.`, `这个高度需要 ${l.need} 颗，往上凑成吉利数。`)),
      h('p', {}, tr(`${l.strings} string${l.strings === 1 ? '' : 's'} of 100${l.skipped ? ', skipping 4 because it sounds like death' : ''}. About ${l.wireM} m of wire.`, `买 ${l.strings} 串，每串 100 颗${l.skipped ? '（跳过不吉利的 4）' : ''}，电线约 ${l.wireM} 米。`)));
    if (topper.value !== (s().topper ?? '')) topper.value = s().topper ?? '';
    inputs.forEach((i, n) => { if (i.el.value !== s().couplet[n] && document.activeElement !== i.el) i.el.value = s().couplet[n]; });
    const hit = COUPLETS.find((c) => c.lines.every((l2, n) => l2 === s().couplet[n])), [a, b] = s().couplet.map((c) => [...c].length);
    verse.textContent = hit ? tr(hit.en, '可以直接用，也可以改成自己的话。') : a !== b ? tr(`The two long lines should match: ${a} and ${b} characters now.`, `上下联字数要一样，现在是 ${a} 个字和 ${b} 个字。`) : tr('Your own words. The fireworks will spell the top line.', '自己写的更有心意。烟花会打出横批。');
  };
  sync();
  return { el, sync };
}
