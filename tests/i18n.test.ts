import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { read } from '../src/culture/luck';
import { FEST } from '../src/culture/lunar';
import { printChecks } from '../src/export/files';
import { nameOf, setLang, storyOf, tr } from '../src/i18n';
import { parsePrompt, type Made } from '../src/prompt/parse';
import { byId, LIBRARY, plaque } from '../src/recipes';
import { COLORWAYS, FINISHES } from '../src/scene/materials';
import { buildMesh } from '../src/sdf/mesh';
import { validateRecipe } from '../src/sdf/validate';
import { hang, starter } from '../src/state';
import { fakeGlyphs } from './helpers';

const HAN = /\p{Script=Han}/u, LATIN = /[A-Za-z]{2,}/;
const goat = { id: 'goat', name: 'Goat', zh: '羊', clashId: 'ox', clashName: 'Ox', clashZh: '牛' };
const make = (s: string) => { const r = parsePrompt(s); if ('error' in r) throw new Error(r.error); return r as Made; };
const texts = (m: Made) => m.recipe.parts.filter((p) => p.shape === 'text').map((p) => p.text);
/** Chinese all the way through: no English left behind. */
const chinese = (s: string) => { expect(s).toMatch(HAN); expect(s).not.toMatch(LATIN); };

describe('in Chinese', () => {
  beforeAll(() => setLang('zh'));
  afterAll(() => setLang('en'));

  it('switches', () => expect(tr('Undo', '撤销')).toBe('撤销'));
  it.each(LIBRARY.map((r) => [r.id, r] as const))('%s has a Chinese name and story', (_, r) => { chinese(nameOf(r)); chinese(storyOf(r)); expect(validateRecipe(r).recipe).toMatchObject({ zhName: r.zhName, zhMeaning: r.zhMeaning }); });
  it('names every finish, colour and festival day', () => { for (const f of FINISHES) expect(f.zhName).toMatch(HAN); for (const c of COLORWAYS) chinese(c.zh); for (const f of Object.values(FEST)) chinese(f[2]); chinese(nameOf(plaque('陈'))); });
  it('reads the tree, good and bad', () => {
    const bad = { ...starter(), topper: null, hung: [hang('rat', 0.2, 0), hang('ox', 0.4, 0.3), hang('koi', 0.3, 0.1), hang('goat', 0.3, 0.2)] };
    for (const s of [starter(), bad, { ...bad, hung: bad.hung.slice(0, 3) }, { ...bad, hung: [] }]) for (const o of read(s, (id) => byId.get(id), goat).omens) { chinese(o.text); chinese(o.why); if (o.fix) chinese(o.fix.label); }
  });
  it('explains the print checks', () => {
    const { report } = buildMesh(byId.get('goat')!, fakeGlyphs(byId.get('goat')!), { voxel: 1, analyze: true });
    for (const flat of [true, false]) for (const r of [report!, { ...report!, watertight: false, solids: 3, baseAreaMm2: 0, overhangPct: 40 }]) for (const c of printChecks(r, flat).checks) { chinese(c.label); chinese(c.detail.replace(/\d+(\.\d+)?/g, '')); }
  });
  it('says what is wrong with a recipe', () => { const { errors } = validateRecipe({ id: 'x', name: 'x', parts: [{ shape: 'blob' }] }); expect(errors.length).toBeGreaterThan(0); for (const e of errors) expect(e).toMatch(HAN); });
});

describe('Chinese prompts', () => {
  beforeAll(() => setLang('zh'));
  afterAll(() => setLang('en'));

  it.each([['坐在祥云上的小兔子', '兔'], ['抱着元宝的老虎', '虎'], ['拿着红包的财神', '财神'], ['大鼓旁边的马', '马'], ['开心的小狗', '狗'], ['龙抱着金色的元宝', '龙'], ['写着年年有余的红包', '红包'], ['帮我做一个玉做的龙', '龙']])('“%s” is a %s', (p, zh) => { const m = make(p); expect(m.recipe.zh).toBe(zh); expect(m.unknown).toEqual([]); });
  it.each([['姓陈', '陈'], ['林家', '林'], ['福字灯笼', '福'], ['陈氏灯笼', '陈'], ['灯笼上写着平安', '平安'], ['写着“旺”的鼓', '旺'], ['大展宏图', '大展宏图']])('“%s” letters %s', (p, t) => { const m = make(p); expect(texts(m)).toContain(t); expect(m.unknown).toEqual([]); });
  it('reads finishes and colours', () => { expect(make('玉兔').finish).toBe('jade'); expect(make('金龙').finish).toBe('gold'); expect(make('龙抱着金色的元宝').finish).toBe('lacquer'); expect(make('会发光的灯笼').finish).toBe('glow'); const pot = make('青花瓷茶壶'); expect([pot.finish, pot.recipe.colors.trim]).toEqual(['porcelain', '#1f4fa8']); });
  it('admits what it cannot do', () => { const r = parsePrompt('一架飞机'); expect('error' in r && [r.unknown, r.letters]).toEqual([['飞机'], '飞机']); expect(make('戴墨镜的老虎').unknown).toEqual(['墨镜']); });
  it('answers in Chinese', () => { for (const p of ['胖胖的龙抱着金元宝', '骑着锦鲤的小猪', '戴墨镜的老虎', '扭扭的灯笼', '写着“旺”的高灯笼']) for (const n of make(p).notes) chinese(n); });
  // The suggestions in src/ui/make.ts.
  for (const p of ['云上的玉兔', '胖胖的龙抱着金元宝', '骑着锦鲤的小猪', '姓陈', '青花瓷茶壶', '写着“旺”的高灯笼', '财神爷拿着红包'])
    it(`“${p}” prints as one piece`, () => {
      const v = validateRecipe(make(p).recipe); expect(v.errors).toEqual([]);
      const r = buildMesh(v.recipe!, fakeGlyphs(v.recipe!), { voxel: 0.6, analyze: true }).report!; expect([r.watertight, r.solids]).toEqual([true, 1]);
    });
});
