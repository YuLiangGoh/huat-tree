import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { extractJson } from '../src/prompt/brief';
import { parsePrompt, type Made } from '../src/prompt/parse';
import { buildMesh } from '../src/sdf/mesh';
import { validateRecipe } from '../src/sdf/validate';
import { decode, encode, starter } from '../src/state';
import { fakeGlyphs } from './helpers';

const make = (s: string) => { const r = parsePrompt(s); if ('error' in r) throw new Error(r.error); return r as Made; };
const texts = (m: Made) => m.recipe.parts.filter((p) => p.shape === 'text').map((p) => p.text);

describe('the offline maker', () => {
  it('reads finish and companion', () => { const m = make('a jade rabbit on a cloud'); expect(m.finish).toBe('jade'); expect(m.notes.join()).toContain('Rabbit on lucky cloud'); });
  it('reads colours in order', () => { const m = make('a blue lantern with gold trim'); expect(m.recipe.colors.main).toBe('#1f4fa8'); expect(m.recipe.colors.trim).toBe('#e6ac3d'); expect(m.finish).toBe('lacquer'); });
  it('knows a red packet is not a red thing', () => expect(make('红包').recipe.zh).toBe('红包'));
  it('understands Chinese', () => { const m = make('一只抱着元宝的老虎'); expect(m.notes.join()).toMatch(/Tiger holding gold ingot/); expect(m.unknown).toEqual([]); });
  it('looks up surnames', () => { expect(texts(make('surname Goh'))).toEqual(['吴']); expect(texts(make('the Tan family'))).toEqual(['陈']); });
  it('letters an ornament', () => { expect(texts(make('a gold lantern that says 發'))).toEqual(['發']); expect(texts(make('恭喜發財'))).toEqual(['恭喜發財']); });
  it('admits what it cannot do', () => { const r = parsePrompt('a helicopter'); expect('error' in r && r.unknown).toEqual(['helicopter']); expect(make('a dragon playing saxophone').unknown).toContain('saxophone'); });
  for (const p of ['a jade rabbit on a cloud', 'tiger holding a pineapple', 'chubby dragon holding a gold ingot', 'twisted gold lantern that says 發', 'dog in a tangyuan bowl', 'pig riding a koi', 'surname Goh', '一只抱着元宝的老虎', 'rabbit wearing a lantern', '骑着锦鲤的猪', 'horse beside a drum'])
    it(`“${p}” prints as one piece`, () => {
      const m = make(p), v = validateRecipe(m.recipe); expect(v.errors).toEqual([]);
      const r = buildMesh(v.recipe!, fakeGlyphs(m.recipe), { voxel: 0.6, analyze: true }).report!;
      expect(r.watertight).toBe(true); expect(r.solids).toBe(1);
    });
});

describe('recipes from outside', () => {
  it('finds JSON in a chatty reply', () => expect(extractJson('Sure!\n```json\n{"a":1}\n```\nEnjoy')).toEqual({ a: 1 }));
  it('explains what is wrong', () => { expect(validateRecipe({ parts: [{ shape: 'blob' }] }).errors[0]).toContain('unknown shape'); expect(validateRecipe({ parts: [{ shape: 'cylinder', r: 3 }] }).errors[0]).toContain('needs h'); });
  it('accepts the example in the README', () => {
    const v = validateRecipe(extractJson(readFileSync(new URL('../README.md', import.meta.url), 'utf8').split('```json')[1].split('```')[0])); expect(v.errors).toEqual([]);
    const r = buildMesh(v.recipe!, fakeGlyphs(v.recipe!), { voxel: 0.6, analyze: true }).report!; expect([r.watertight, r.solids]).toEqual([true, 1]);
  });
  it('clamps silly numbers and strips odd colours', () => {
    const r = validateRecipe({ id: '../<x>', colors: { main: 'url(evil)' }, parts: [{ shape: 'sphere', r: 1e9, color: '"><script>' }] }).recipe!;
    expect(r.parts[0].r).toBe(150); expect(r.id).not.toMatch(/[<>./]/); expect(Object.values(r.colors)).toEqual(['#c9151e', '#e6ac3d']); expect(r.parts[0].color).toBe('main');
  });
  it('refuses recipe bombs', () => { expect(validateRecipe({ parts: Array.from({ length: 5000 }, () => ({ shape: 'sphere', r: 5 })) }).errors.length).toBeGreaterThan(0); });
});

describe('share links', () => {
  it('survive the round trip', () => {
    const s = starter(); s.night = true; s.greeting = { to: 'Ah Ma', from: '小明', msg: '身体健康!' }; s.custom = [make('a jade rabbit on a cloud').recipe]; s.hung[0].recipe = s.custom[0].id;
    const b = decode(encode(s))!;
    expect(b.greeting).toEqual(s.greeting); expect(b.hung.length).toBe(s.hung.length); expect(b.hung[0].recipe).toBe(s.custom[0].id); expect(b.custom[0].name).toBe('A jade rabbit on a cloud'); expect(b.couplet).toEqual(s.couplet); expect(b.night).toBe(true);
  });
  it('fit in a message', () => expect(encode(starter()).length).toBeLessThan(700));
  it('ignore nonsense', () => { for (const c of ['', 'abc', '%%%', btoa('hello')]) expect(decode(c)).toBeNull(); });
});
