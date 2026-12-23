/** Lucky numbers and the almanac's opinion of your tree. */
import { inline, tr } from '../i18n';
import type { Blessing, Recipe } from '../sdf/types';
import type { Density, TreeState } from '../state';

/** 4 (四) sounds like death (死), so it never appears. */
export const unlucky = (n: number) => String(n).includes('4');
const ENDINGS = ['8', '6', '9'];
/** The smallest number at or above n that reads well: no 4 anywhere, ending in 8. */
export function luckyUp(n: number): number {
  let m = Math.max(1, Math.ceil(n));
  while (unlucky(m) || !String(m).endsWith('8')) m++;
  return m;
}
export const lucky = (n: number) => n > 0 && !unlucky(n) && ENDINGS.some((e) => String(n).endsWith(e));

const SOUNDS: Record<string, [string, string]> = {
  '8': ['发', 'prosper'], '18': ['要发', 'going to prosper'], '28': ['易发', 'easily prosper'], '68': ['路发', 'prosper all the way'], '88': ['发发', 'prosper, prosper'],
  '128': ['一易发', 'one easy fortune'], '168': ['一路发', 'prosper all the way'], '188': ['要发发', 'going to prosper twice'], '268': ['易路发', 'an easy road to fortune'], '288': ['易发发', 'easy, prosper, prosper'],
  '328': ['生易发', 'business prospers easily'], '368': ['生路发', 'a livelihood that prospers'], '388': ['生发发', 'grow and prosper'], '518': ['我要发', 'I am going to prosper'], '528': ['我易发', 'I prosper easily'], '588': ['我发发', 'I prosper, prosper'],
  '668': ['路路发', 'every road prospers'], '688': ['路发发', 'a road that prospers twice'], '888': ['发发发', 'prosper, prosper, prosper'], '1288': ['要易发发', 'going to prosper easily'], '1688': ['一路发发', 'prosper all the way, twice'],
};
export const sound = (n: number): [string, string] => SOUNDS[n] ?? ['发', 'ends in 8, so it prospers'];

/** Lights per 30 cm of height for a tree you see from every side. */
export const PER_30CM: Record<Density, number> = { quiet: 50, classic: 100, huat: 200 };

export function lights(heightCm: number, density: Density) {
  const need = (heightCm / 30) * PER_30CM[density], count = luckyUp(need);
  let strings = Math.ceil(count / 100);
  const skipped = unlucky(strings);
  while (unlucky(strings)) strings++;
  return { need: Math.round(need), count, sound: sound(count), strings, skipped, wireM: Math.round(count * 0.05) };
}
/** A tree looks dressed at roughly one ornament per 5 cm of height. */
export const ornamentTarget = (heightCm: number) => luckyUp(heightCm / 5);

export const BLESSINGS: { id: Blessing; zh: string; name: string; zhName: string }[] = [
  { id: 'fortune', zh: '福', name: 'fortune', zhName: '福气' }, { id: 'prosperity', zh: '禄', name: 'prosperity', zhName: '前程' }, { id: 'longevity', zh: '寿', name: 'long life', zhName: '长寿' }, { id: 'joy', zh: '喜', name: 'joy', zhName: '喜气' }, { id: 'wealth', zh: '财', name: 'wealth', zhName: '财运' },
];

export type Fix = { kind: 'add'; recipe: string } | { kind: 'one' } | { kind: 'part' };
export interface Omen { good: boolean; text: string; why: string; fix?: Fix & { label: string } }
/** The animal of the year and the one it clashes with. */
export interface YearSigns { id: string; name: string; zh: string; clashId: string; clashName: string; clashZh: string }
export interface Reading { score: number; omens: Omen[]; missing: Blessing[] }

/** Full marks are 88, naturally. */
export function read(s: TreeState, get: (id: string) => Recipe | undefined, year: YearSigns): Reading {
  const hung = s.hung.map((h) => ({ h, r: get(h.recipe) })).filter((x): x is { h: (typeof s.hung)[number]; r: Recipe } => !!x.r);
  const omens: Omen[] = [];
  let score = 0;
  const all = [...hung.map((x) => x.r), ...(s.topper ? [get(s.topper)].filter((r): r is Recipe => !!r) : [])];
  const missing = BLESSINGS.filter((b) => !all.some((r) => r.blessing === b.id)).map((b) => b.id);
  score += (5 - missing.length) * 6;
  const best: Record<Blessing, string> = { fortune: 'fu', prosperity: 'koi', longevity: 'gourd', joy: 'lantern', wealth: 'ingot' };
  if (!missing.length) omens.push({ good: true, text: tr('All five blessings', '五福齐全'), why: tr('福禄寿喜财 are each on the tree', '福禄寿喜财，树上一样不少') });
  else for (const m of missing.slice(0, 2)) { const b = BLESSINGS.find((q) => q.id === m)!; omens.push({ good: false, text: tr(`No ${b.name} ${b.zh}`, `缺一个“${b.zh}”`), why: tr(`Nothing on the tree brings ${b.name}`, `树上还没有带来${b.zhName}的挂饰`), fix: { kind: 'add', recipe: best[m], label: tr(`Hang ${inline(get(best[m])!)}`, `挂上${inline(get(best[m])!)}`) } }); }

  const n = s.hung.length;
  if (unlucky(n)) omens.push({ good: false, text: tr(`${n} ornaments`, `${n} 件挂饰`), why: tr('四 sounds like 死, death', '“四”音近“死”，不吉利'), fix: { kind: 'one', label: tr('Hang one more', '再挂一个') } });
  else if (n && n % 2) omens.push({ good: false, text: tr(`${n} is odd`, `${n} 件是单数`), why: tr('好事成双: good things come in pairs', '过年讲究好事成双'), fix: { kind: 'one', label: tr('Hang one more', '再挂一个') } });
  else if (n) { score += 14; omens.push({ good: true, text: tr(`${n} ornaments`, `${n} 件挂饰`), why: n % 10 === 8 ? tr('Ends in 8, the luckiest number', '尾数是 8，最旺') : tr('Even, as good things come in pairs', '双数，好事成双') }); }

  if (lucky(lights(s.heightCm, s.density).count)) score += 12;

  if (all.some((r) => r.id === year.id)) { score += 12; omens.push({ good: true, text: tr(`${year.name} on board`, `${year.zh}已上树`), why: tr('The year’s own animal is welcome', '今年的主角到了') }); }
  else omens.push({ good: false, text: tr(`No ${year.name.toLowerCase()}`, `还缺一只${year.zh}`.replace('只马', '匹马').replace('只龙', '条龙').replace('只蛇', '条蛇').replace('只牛', '头牛').replace('只猪', '头猪')), why: tr('The year’s animal should be here', '今年的生肖该在树上'), fix: { kind: 'add', recipe: year.id, label: tr(`Hang the ${year.name.toLowerCase()}`, `挂上${inline(get(year.id)!)}`) } });

  const at = (id: string) => hung.filter((x) => x.r.id === id).map((x) => x.h.a), clash = at(year.clashId);
  const near = (a: number, b: number) => Math.cos(a - b) > 0;
  if (clash.length && at(year.id).some((a) => clash.some((b) => near(a, b)))) omens.push({ good: false, text: tr(`${year.clashName} beside ${year.name.toLowerCase()}`, `${year.clashZh}和${year.zh}挨着`), why: tr('These two signs clash (六冲)', '这两个生肖六冲'), fix: { kind: 'part', label: tr('Move them apart', '把它们分开') } });
  else { score += 10; if (clash.length) omens.push({ good: true, text: tr(`${year.clashName} kept apart`, `${year.clashZh}已避开`), why: tr(`It clashes with the ${year.name.toLowerCase()}, so opposite sides is right`, `${year.clashZh}和${year.zh}相冲，隔开摆就对了`) }); }

  if (n >= 4) {
    const x = s.hung.reduce((q, h) => q + Math.cos(h.a), 0) / n, y = s.hung.reduce((q, h) => q + Math.sin(h.a), 0) / n;
    if (Math.hypot(x, y) < 0.45) { score += 10; omens.push({ good: true, text: tr('Balanced all round', '四面匀称'), why: tr('No bare side for luck to leak out of', '没有漏福气的空面') }); }
    else omens.push({ good: false, text: tr('One side is bare', '有一面空着'), why: tr('Turn the tree and fill the back', '把树转过来，补一补背面'), fix: { kind: 'one', label: tr('Hang one there', '补挂一个') } });
  }
  return { score, omens: omens.sort((a, b) => Number(a.good) - Number(b.good)), missing };
}
