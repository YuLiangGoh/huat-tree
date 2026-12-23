import { readdirSync } from 'node:fs';
import { unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { Box } from '../src/export/files';
import { lacks } from '../src/fonts';
import { COUPLETS, LIBRARY } from '../src/state';

describe('the zip of ornaments', () => {
  it('opens again with every file whole, in the order they were added', async () => {
    const big = Uint8Array.from({ length: 2_500_000 }, (_, i) => (i * 31 + (i >> 8)) & 255), box = new Box();
    void box.add('01 羊 goat.stl', big); void box.add('empty.txt', new Uint8Array(0)); void box.add('READ ME.txt', new TextEncoder().encode('恭喜发财'));
    const files = unzipSync(new Uint8Array(await (await box.close()).arrayBuffer()));
    expect(Object.keys(files)).toEqual(['01 羊 goat.stl', 'empty.txt', 'READ ME.txt']);
    expect(files['empty.txt']).toHaveLength(0);
    expect(new TextDecoder().decode(files['READ ME.txt'])).toBe('恭喜发财');
    expect(Buffer.compare(files['01 羊 goat.stl'], big)).toBe(0);
  });
});

describe('the small fonts', () => {
  it('have every character the app comes with, so a phone need not load the big ones', () => {
    // Community ornaments may use others. Those show in the system's own font.
    const theirs = new Set(readdirSync(new URL('../src/recipes/community', import.meta.url)).map((f) => f.replace('.json', '')));
    for (const r of LIBRARY.filter((r) => !theirs.has(r.id))) expect([r.id, lacks(`${r.zh}${r.zhName}${r.zhMeaning}`)]).toEqual([r.id, false]);
    for (const c of COUPLETS) expect([c.en, lacks(c.lines.join('')), lacks(c.lines.join(''), 'brush')]).toEqual([c.en, false, false]);
  });
  it('know what they lack', () => {
    expect(lacks('龘')).toBe(true); expect(lacks('發', 'brush')).toBe(true); expect(lacks('發')).toBe(false); expect(lacks('Happy New Year! 2027')).toBe(false);
  });
});
