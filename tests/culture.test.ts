import { describe, expect, it } from 'vitest';
import { animalZh, ganzhi, lunar, lunarText, lunarYear, newYear, season } from '../src/culture/lunar';
import { lights, lucky, luckyUp, ornamentTarget, read, unlucky } from '../src/culture/luck';
import { byId, zodiac } from '../src/recipes';
import { hang, starter } from '../src/state';

const goat = { id: 'goat', name: 'Goat', zh: '羊', clashId: 'ox', clashName: 'Ox', clashZh: '牛' };

describe('calendar', () => {
  // Published dates, not computed ones.
  it.each([[2024, 2, 10], [2025, 1, 29], [2026, 2, 17], [2027, 2, 6], [2028, 1, 26], [2029, 2, 13], [2030, 2, 3], [1959, 2, 8], [1988, 2, 17], [2000, 2, 5], [2031, 1, 23], [2033, 1, 31], [2034, 2, 19]])('New Year %i is %i/%i', (y, m, d) => expect(newYear(y)).toEqual({ y, m, d }));
  it('knows 2027 is the Fire Goat', () => { expect(ganzhi(2027)).toBe('丁未'); expect(animalZh(2027)).toBe('羊'); expect(ganzhi(2024)).toBe('甲辰'); expect(zodiac[7].id).toBe('goat'); });
  it('counts down, then holds through the Lantern Festival', () => {
    expect(season(new Date(2026, 11, 23)).days).toBe(45);
    expect(season(new Date(2027, 1, 6)).days).toBe(0);
    expect(season(new Date(2027, 1, 20)).days).toBe(-14);
    expect(season(new Date(2027, 1, 21)).date.y).toBe(2028);
  });
  it('writes lunar dates', () => { expect(lunarText(new Date(2027, 1, 6))).toBe('正月初一'); expect(lunarText(new Date(2027, 1, 20))).toBe('正月十五'); expect(lunarText(new Date(2027, 1, 5))).toBe('腊月廿九'); expect(lunarText(new Date(2026, 11, 23))).toBe('十一月十五'); });
  it('handles leap months', () => { expect(lunar({ y: 2025, m: 7, d: 25 })).toEqual({ month: 6, day: 1, leap: true }); expect(lunar({ y: 2025, m: 10, d: 6 })).toEqual({ month: 8, day: 15, leap: false }); });
  it('puts January babies in the year before', () => { expect(lunarYear({ y: 1997, m: 1, d: 10 })).toBe(1996); expect(lunarYear({ y: 1997, m: 3, d: 1 })).toBe(1997); });
});

describe('luck', () => {
  it('never says 4', () => { for (let n = 1; n < 2500; n++) { const m = luckyUp(n); expect(m).toBeGreaterThanOrEqual(n); expect(unlucky(m)).toBe(false); expect(lucky(m)).toBe(true); } });
  it('works out lights for any tree', () => {
    expect(lights(90, 'classic')).toMatchObject({ need: 300, count: 308 });
    for (let h = 40; h <= 240; h += 5) for (const d of ['quiet', 'classic', 'huat'] as const) { const l = lights(h, d); expect(l.count).toBeGreaterThanOrEqual(l.need); expect(l.strings * 100).toBeGreaterThanOrEqual(l.count); expect(unlucky(l.strings)).toBe(false); }
    expect(unlucky(ornamentTarget(200))).toBe(false);
  });
  it('gives the starter tree full marks', () => expect(read({ ...starter() }, (id) => byId.get(id), goat).score).toBe(88));
  it('minds the number four, and clashing signs', () => {
    const s = { ...starter(), hung: [hang('goat', 0.2, 0), hang('ox', 0.4, 0.3), hang('koi', 0.3, 2), hang('fu', 0.3, 4)] };
    const bad = read(s, (id) => byId.get(id), goat).omens.filter((o) => !o.good).map((o) => o.text).join();
    expect(bad).toContain('4 ornaments'); expect(bad).toContain('Ox beside goat');
  });
});
