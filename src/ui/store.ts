/** The tree being edited, with undo, autosave and a few things to do to it. */
import { byId, LIBRARY } from '../recipes';
import { animalIndex, civil, ganzhi, season } from '../culture/lunar';
import { ornamentTarget, unlucky, type Fix } from '../culture/luck';
import { boundsOf } from '../prompt/parse';
import { ZODIAC } from '../recipes/zodiac';
import { validateRecipe } from '../sdf/validate';
import type { Recipe } from '../sdf/types';
import { hang, recipeOf, save, type Hung, type TreeState } from '../state';

const MINE = 'huat-tree/mine';
function loadMine(): Recipe[] {
  try { return (JSON.parse(localStorage.getItem(MINE) ?? '[]') as unknown[]).flatMap((r) => { const v = validateRecipe(r); return v.recipe ? [v.recipe] : []; }); } catch { return []; }
}

/** `?today=2027-02-06` shows the page as it will look on another day. */
export function today(): Date {
  const m = new URLSearchParams(location.search).get('today')?.match(/^(\d{4})-(\d\d)-(\d\d)$/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : new Date();
}
export function thisYear() {
  const now = today(), s = season(now), i = animalIndex(s.date.y), name = byId.get(ZODIAC[i])!.name, clash = (i + 6) % 12;
  return { now, civil: civil(now), ...s, ganzhi: ganzhi(s.date.y), zh: byId.get(ZODIAC[i])!.zh, id: ZODIAC[i] as string, name, clashId: ZODIAC[clash] as string, clashName: byId.get(ZODIAC[clash])!.name, clashZh: byId.get(ZODIAC[clash])!.zh };
}

const shapes = new WeakMap<Recipe, number>();
/** Width over height, so a four-character plaque is not hung as tall as a lantern. */
function aspect(r: Recipe | undefined): number {
  if (!r) return 1;
  let v = shapes.get(r);
  if (!v) { const b = boundsOf(r.parts, r.colors); shapes.set(r, (v = Math.min(5, Math.max(0.3, ((b.hi[0] - b.lo[0]) / (b.hi[1] - b.lo[1])) || 1)))); }
  return v;
}
const at = (t: number, a: number) => { const r = 0.7 + 3 * (1 - t); return [Math.sin(a) * r, t * 8, Math.cos(a) * r]; };

export class Store {
  selected: string | null = null;
  private past: TreeState[] = [];
  private group = '';
  private when = 0;
  private timer = 0;
  private subs = new Set<() => void>();
  /** Where edits are kept. A shared tree swaps this so it never overwrites the visitor's own. */
  persist: (s: TreeState) => void = save;
  constructor(public state: TreeState) { this.state = this.withMine(state); }

  private withMine(s: TreeState): TreeState { const seen = new Set(s.custom.map((r) => r.id)); return { ...s, custom: [...s.custom, ...loadMine().filter((r) => !seen.has(r.id))].slice(0, 60) }; }
  on(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  emit() { for (const f of [...this.subs]) f(); }
  get = (id: string) => recipeOf(this.state, id);
  get canUndo() { return this.past.length > 0; }

  /** Changes sharing a `group` in quick succession, such as a slider drag, undo as one. */
  commit(patch: Partial<TreeState>, group = '') {
    const now = performance.now();
    if (!group || group !== this.group || now - this.when > 1200) { this.past.push(this.state); if (this.past.length > 80) this.past.shift(); }
    this.group = group; this.when = now;
    this.set(patch);
  }
  /** A change that is not worth an undo step. */
  set(patch: Partial<TreeState>) {
    this.state = { ...this.state, ...patch };
    clearTimeout(this.timer); this.timer = window.setTimeout(() => this.flush(), 350);
    this.emit();
  }
  /** Saves now if a change is still waiting to be saved. */
  flush() { if (!this.timer) return; clearTimeout(this.timer); this.timer = 0; this.persist(this.state); }
  /** Shows a tree without saving it over the visitor's own. */
  replace(s: TreeState) { clearTimeout(this.timer); this.timer = 0; this.state = this.withMine(s); this.past = []; this.selected = null; this.emit(); }
  undo() { const p = this.past.pop(); if (!p) return; this.group = ''; if (this.selected && !p.hung.some((h) => h.id === this.selected)) this.selected = null; this.set({ ...p, custom: this.state.custom }); }

  find = (id: string | null) => this.state.hung.find((h) => h.id === id);
  select(id: string | null) { if (this.selected === id) return; this.selected = id; this.emit(); }
  edit(id: string, patch: Partial<Hung>, group = '') { this.commit({ hung: this.state.hung.map((h) => (h.id === id ? { ...h, ...patch } : h)) }, group && `${id}/${group}`); }
  remove(id: string) { if (this.selected === id) this.selected = null; this.commit({ hung: this.state.hung.filter((h) => h.id !== id) }); }
  add(recipe: string, more: Partial<Hung> = {}): Hung {
    const h = this.fresh(recipe, this.state.hung, more);
    this.commit({ hung: [...this.state.hung, h] });
    return h;
  }
  /** Takes in a recipe made here or pasted from elsewhere. */
  adopt(r: Recipe) {
    const id = byId.has(r.id) || !r.id.startsWith('my-') ? `my-${r.id}`.slice(0, 60) : r.id, mine = { ...r, id };
    this.state = { ...this.state, custom: [mine, ...this.state.custom.filter((c) => c.id !== id)].slice(0, 60) };
    try { localStorage.setItem(MINE, JSON.stringify([mine, ...loadMine().filter((c) => c.id !== id)].slice(0, 40))); } catch { /* private window */ }
    return mine;
  }

  private fresh(recipe: string, others: Hung[], more: Partial<Hung> = {}): Hung {
    const kin = others.find((h) => h.recipe === recipe), year = thisYear(), foe = recipe === year.clashId ? year.id : recipe === year.id ? year.clashId : '';
    const wide = aspect(this.get(recipe)), mm = more.mm ?? kin?.mm ?? SIZES[recipe] ?? Math.round(Math.max(30, 74 / Math.max(1, wide / 1.3))), half = (h: Hung) => (h.mm * aspect(this.get(h.recipe))) / this.state.heightCm / 2, own = (mm * wide) / this.state.heightCm / 2;
    let best = { t: 0.4, a: 0 }, score = -Infinity;
    for (let i = 0; i < 360; i++) {
      const t = 0.1 + 0.64 * ((i * 0.618034) % 1), a = ((i * 137.508) % 360) * (Math.PI / 180) - Math.PI, p = at(t, a);
      let near = 9;
      for (const h of others) {
        const q = at(h.t, h.a), d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - half(h) - own;
        near = Math.min(near, h.recipe === recipe ? d - 1 : d);
        if (h.recipe === foe && Math.cos(a - h.a) > 0) near = -9;
      }
      if (near > score) { score = near; best = { t, a }; }
    }
    return hang(recipe, best.t, best.a, { mm, ...more });
  }

  /** What the tree needs most: missing blessings first, then whatever is not on it yet. */
  suggest(n: number): Recipe[] {
    const { hung, topper } = this.state, count = new Map<string, number>(), have = new Set([...hung.map((h) => h.recipe), topper ?? '']);
    for (const id of have) { const b = this.get(id)?.blessing; if (b) count.set(b, (count.get(b) ?? 0) + 1); }
    const { id, clashId } = thisYear(), rank = (r: Recipe, i: number) => (count.get(r.blessing) ?? 0) * 3 + (have.has(r.id) ? 40 : 0) + (r.id === id ? -9 : 0) + (r.id === clashId ? 60 : 0) + (ZODIAC.includes(r.id as never) ? 8 : 0) + ((i * 7) % 11) * 0.4;
    const list = LIBRARY.map((r, i) => ({ r, s: rank(r, i) })).sort((a, b) => a.s - b.s).map((x) => x.r), out: Recipe[] = [], used = new Set<string>();
    for (const r of list) if (!used.has(r.blessing)) { used.add(r.blessing); out.push(r); }
    return [...out, ...list.filter((r) => !out.includes(r))].slice(0, n);
  }
  /** Hangs ornaments until the tree looks dressed, always landing on a lucky number. */
  fillUp(): number {
    const { heightCm, hung } = this.state, list = [...hung];
    let goal = Math.max(ornamentTarget(heightCm), 8); if (list.length >= goal) goal = list.length + 2;
    while (unlucky(goal) || goal % 2) goal++;
    const pool = this.suggest(LIBRARY.length).filter((r) => !ZODIAC.includes(r.id as never) || r.id === thisYear().id);
    for (let i = 0; list.length < goal; i++) { const r = pool[i % pool.length]; list.push(this.fresh(r.id, list, { finish: r.id === 'ingot' || r.id === 'coin' ? 'gold' : 'lacquer' })); }
    this.commit({ hung: list });
    return goal - hung.length;
  }
  fix(f: Fix): Hung | undefined {
    if (f.kind === 'add') return this.add(f.recipe);
    if (f.kind === 'one') return this.add(this.suggest(1)[0].id);
    const y = thisYear(), own = this.state.hung.filter((h) => h.recipe === y.id), foes = this.state.hung.filter((h) => h.recipe === y.clashId);
    if (!own.length || !foes.length) return;
    // Face the clashing animal away from the average direction of the year's own.
    const a = Math.atan2(own.reduce((s, h) => s + Math.sin(h.a), 0), own.reduce((s, h) => s + Math.cos(h.a), 0)) + Math.PI;
    this.commit({ hung: this.state.hung.map((h) => { const i = foes.indexOf(h); return i < 0 ? h : { ...h, a: a + (i - (foes.length - 1) / 2) * 0.5 }; }) });
    return this.find(foes[0].id);
  }
}
/** Hung sizes that differ from the usual 74 mm, so that a tangyuan is not as big as a lion. */
const SIZES: Record<string, number> = { ingot: 50, mandarin: 58, pineapple: 84, lion: 82, fu: 84, knot: 88, firecrackers: 86, dumpling: 52, mahjong: 60, cloud: 48, tart: 50, tangyuan: 54, niangao: 54, koi: 80, coin: 66, teapot: 62 };
