/** Lucky numbers and the almanac's opinion of your tree. */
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

export const BLESSINGS: { id: Blessing; zh: string; name: string }[] = [
  { id: 'fortune', zh: '福', name: 'fortune' }, { id: 'prosperity', zh: '禄', name: 'prosperity' }, { id: 'longevity', zh: '寿', name: 'long life' }, { id: 'joy', zh: '喜', name: 'joy' }, { id: 'wealth', zh: '财', name: 'wealth' },
];

export type Fix = { kind: 'add'; recipe: string } | { kind: 'one' } | { kind: 'part' };
export interface Omen { good: boolean; text: string; why: string; fix?: Fix & { label: string } }
export interface Reading { score: number; omens: Omen[]; missing: Blessing[] }

/** Full marks are 88, naturally. */
export function read(s: TreeState, get: (id: string) => Recipe | undefined, year: { id: string; name: string; clashId: string; clashName: string }): Reading {
  const hung = s.hung.map((h) => ({ h, r: get(h.recipe) })).filter((x): x is { h: (typeof s.hung)[number]; r: Recipe } => !!x.r);
  const omens: Omen[] = [];
  let score = 0;
  const all = [...hung.map((x) => x.r), ...(s.topper ? [get(s.topper)].filter((r): r is Recipe => !!r) : [])];
  const missing = BLESSINGS.filter((b) => !all.some((r) => r.blessing === b.id)).map((b) => b.id);
  score += (5 - missing.length) * 6;
  const best: Record<Blessing, string> = { fortune: 'fu', prosperity: 'koi', longevity: 'gourd', joy: 'lantern', wealth: 'ingot' };
  if (!missing.length) omens.push({ good: true, text: 'All five blessings', why: '福禄寿喜财 are each on the tree' });
  else for (const m of missing.slice(0, 2)) { const b = BLESSINGS.find((q) => q.id === m)!; omens.push({ good: false, text: `No ${b.name} ${b.zh}`, why: `Nothing on the tree brings ${b.name}`, fix: { kind: 'add', recipe: best[m], label: `Hang ${get(best[m])?.name.toLowerCase() ?? 'one'}` } }); }

  const n = s.hung.length;
  if (unlucky(n)) omens.push({ good: false, text: `${n} ornaments`, why: '四 sounds like 死, death', fix: { kind: 'one', label: 'Hang one more' } });
  else if (n && n % 2) omens.push({ good: false, text: `${n} is odd`, why: '好事成双: good things come in pairs', fix: { kind: 'one', label: 'Hang one more' } });
  else if (n) { score += 14; omens.push({ good: true, text: `${n} ornaments`, why: n % 10 === 8 ? 'Ends in 8, the luckiest number' : 'Even, as good things come in pairs' }); }

  if (lucky(lights(s.heightCm, s.density).count)) score += 12;

  if (all.some((r) => r.id === year.id)) { score += 12; omens.push({ good: true, text: `${year.name} on board`, why: `The year’s own animal is welcome` }); }
  else omens.push({ good: false, text: `No ${year.name.toLowerCase()}`, why: 'The year’s animal should be here', fix: { kind: 'add', recipe: year.id, label: `Hang the ${year.name.toLowerCase()}` } });

  const at = (id: string) => hung.filter((x) => x.r.id === id).map((x) => x.h.a), clash = at(year.clashId);
  const near = (a: number, b: number) => Math.cos(a - b) > 0;
  if (clash.length && at(year.id).some((a) => clash.some((b) => near(a, b)))) omens.push({ good: false, text: `${year.clashName} beside ${year.name.toLowerCase()}`, why: 'These two signs clash (六冲)', fix: { kind: 'part', label: 'Move them apart' } });
  else { score += 10; if (clash.length) omens.push({ good: true, text: `${year.clashName} kept apart`, why: `It clashes with the ${year.name.toLowerCase()}, so opposite sides is right` }); }

  if (n >= 4) {
    const x = s.hung.reduce((q, h) => q + Math.cos(h.a), 0) / n, y = s.hung.reduce((q, h) => q + Math.sin(h.a), 0) / n;
    if (Math.hypot(x, y) < 0.45) { score += 10; omens.push({ good: true, text: 'Balanced all round', why: 'No bare side for luck to leak out of' }); }
    else omens.push({ good: false, text: 'One side is bare', why: 'Turn the tree and fill the back', fix: { kind: 'one', label: 'Hang one there' } });
  }
  return { score, omens: omens.sort((a, b) => Number(a.good) - Number(b.good)), missing };
}
