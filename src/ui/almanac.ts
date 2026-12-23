/** The tear-off calendar page: days to New Year, and what the almanac makes of your tree. */
import { FEST, lunarText } from '../culture/lunar';
import { read, type Omen } from '../culture/luck';
import { locale, tr } from '../i18n';
import { button, fill, h, icon, zh } from './dom';
import { thisYear, type Store } from './store';

const fmt = (o: Intl.DateTimeFormatOptions, d: Date) => new Intl.DateTimeFormat(locale(), o).format(d);

export function almanac(store: Store) {
  const y = thisYear(), dayOf = (day: number) => new Date(y.date.y, y.date.m - 1, y.date.d + day - 1, 12), ny = new Date(y.date.y, y.date.m - 1, y.date.d, 12), fest = FEST[-y.days], inSeason = y.days <= 0;
  const big = inSeason ? 1 - y.days : y.days;
  const event = fest && h('span', {}, tr<Node | string>(zh(fest[0]), ''), tr(` ${fest[1]}`, fest[2]));
  const caption = inSeason
    ? [h('b', {}, tr(`Day ${big} of the new year`, `${big > 10 ? '正月' : '大年'}${lunarText(dayOf(big)).slice(-2)}`)), event ?? h('span', {}, tr('Lanterns stay up until day 15', '灯笼挂到正月十五'))]
    : [h('b', {}, tr(big === 1 ? 'day to New Year' : 'days to New Year', '天后就是春节')), event ?? h('span', {}, fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, ny))];
  const score = h('b', {}), stamp = h('div', { class: 'stamp', role: 'img' }, score, h('span', {}, tr('of 88', '满分88')));
  const good = h('ul', {}), bad = h('ul', {}), tip = h('p', {});
  // On phones the calendar shrinks to one line, with only the most pressing advice under it.
  const more = h('button', { type: 'button', class: 'more', 'aria-expanded': 'false', 'aria-label': tr('All the omens', '全部宜忌'), onclick: () => more.setAttribute('aria-expanded', String(el.classList.toggle('open'))) }, icon('down'));
  let last = -1;

  const el = h('header', { class: 'almanac' },
    h('div', { class: 'binding', 'aria-hidden': 'true' }, h('i'), h('i')),
    h('div', { class: 'face' },
      h('p', { class: 'date' }, h('span', {}, fmt({ month: 'short' }, y.now)), h('b', {}, String(y.civil.d)), h('span', {}, fmt({ weekday: 'short' }, y.now))),
      h('p', { class: 'column', lang: 'zh' }, `${y.ganzhi}${y.zh}年`),
      h('p', { class: `numeral n${String(big).length}` }, String(big)),
      h('p', { class: 'column', lang: 'zh' }, lunarText(y.now)),
      stamp),
    h('p', { class: 'caption' }, caption),
    h('div', { class: 'tip' }, tip, more),
    h('div', { class: 'yiji' },
      h('section', { class: 'yi' }, h('h2', {}, zh('宜'), h('small', {}, tr('In favour', '好兆头'))), good),
      h('section', { class: 'ji' }, h('h2', {}, zh('忌'), h('small', {}, tr('Fix these', '要化解'))), bad)));

  const fix = (o: Omen) => o.fix && button(o.fix.label, () => { const hung = store.fix(o.fix!); if (hung) store.select(null); }, { class: 'fix' });
  const sync = () => {
    const r = read(store.state, store.get, y), worst = r.omens.find((o) => !o.good);
    fill(tip, zh(worst ? '忌' : '宜', worst ? 'no' : ''), h('b', {}, worst ? worst.text : tr('Nothing to avoid. Full marks.', '百无禁忌，满分！')), worst && fix(worst));
    score.textContent = String(r.score);
    stamp.setAttribute('aria-label', tr(`Huat score: ${r.score} out of 88`, `发财指数：${r.score} 分，满分 88`));
    stamp.classList.toggle('full', r.score === 88);
    if (last >= 0 && r.score > last) { stamp.classList.remove('hit'); void stamp.offsetWidth; stamp.classList.add('hit'); }
    last = r.score;
    fill(good, r.omens.filter((o) => o.good).slice(0, 4).map((o) => h('li', { title: o.why }, o.text)), !r.omens.some((o) => o.good) && h('li', { class: 'none' }, tr('Nothing yet', '暂时没有')));
    fill(bad, r.omens.filter((o) => !o.good).slice(0, 3).map((o) => h('li', {}, h('span', {}, o.text), h('small', {}, o.why), fix(o))),
      !r.omens.some((o) => !o.good) && h('li', { class: 'none' }, tr('Nothing to avoid. Full marks.', '百无禁忌，满分！')));
  };
  sync();
  return { el, sync };
}
