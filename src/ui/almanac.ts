/** The tear-off calendar page: days to New Year, and what the almanac makes of your tree. */
import { FEST, lunarText } from '../culture/lunar';
import { read } from '../culture/luck';
import { button, fill, h, zh } from './dom';
import { thisYear, type Store } from './store';

const fmt = (o: Intl.DateTimeFormatOptions, d: Date) => new Intl.DateTimeFormat('en-GB', o).format(d);

export function almanac(store: Store) {
  const y = thisYear(), ny = new Date(y.date.y, y.date.m - 1, y.date.d, 12), fest = FEST[-y.days], inSeason = y.days <= 0;
  const big = inSeason ? 1 - y.days : y.days;
  const caption = inSeason
    ? [h('b', {}, `Day ${big} of the new year`), fest ? h('span', {}, zh(fest[0]), ` ${fest[1]}`) : h('span', {}, 'Lanterns stay up until day 15')]
    : [h('b', {}, big === 1 ? 'day to New Year' : 'days to New Year'), h('span', {}, fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, ny))];
  const score = h('b', {}), stamp = h('div', { class: 'stamp', role: 'img' }, score, h('span', {}, 'of 88'));
  const good = h('ul', {}), bad = h('ul', {});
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
    h('div', { class: 'yiji' },
      h('section', { class: 'yi' }, h('h2', {}, zh('宜'), h('small', {}, 'In favour')), good),
      h('section', { class: 'ji' }, h('h2', {}, zh('忌'), h('small', {}, 'Fix these')), bad)));

  const sync = () => {
    const r = read(store.state, store.get, y);
    score.textContent = String(r.score);
    stamp.setAttribute('aria-label', `Huat score: ${r.score} out of 88`);
    stamp.classList.toggle('full', r.score === 88);
    if (last >= 0 && r.score > last) { stamp.classList.remove('hit'); void stamp.offsetWidth; stamp.classList.add('hit'); }
    last = r.score;
    fill(good, r.omens.filter((o) => o.good).slice(0, 4).map((o) => h('li', { title: o.why }, o.text)), !r.omens.some((o) => o.good) && h('li', { class: 'none' }, 'Nothing yet'));
    fill(bad, r.omens.filter((o) => !o.good).slice(0, 3).map((o) => h('li', {}, h('span', {}, o.text), h('small', {}, o.why), o.fix && button(o.fix.label, () => { const hung = store.fix(o.fix!); if (hung) store.select(null); }, { class: 'fix' }))),
      !r.omens.some((o) => !o.good) && h('li', { class: 'none' }, 'Nothing to avoid. Full marks.'));
  };
  sync();
  return { el, sync };
}
