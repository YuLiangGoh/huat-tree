"""Cuts the fonts down to the characters the app itself uses.

    pip install fonttools brotli
    python3 scripts/fonts.py

The font packages split each Chinese font into about 100 files, and one screen of text needs 30 of
them. This picks out the characters that appear in the source and packs them into two files per font:
what the first screen shows, and the rest. Anything else that people type still comes from the
packages (see src/fonts/index.ts), so run this again when you like, not every time.
"""
import glob, io, os, re
from fontTools import merge, subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PKG, OUT = f'{ROOT}/node_modules', f'{ROOT}/src/fonts'
HAN = r'[\u3400-\u9fff]'
PUNCT = '，。、：！？“”（）·…'

# What a first visit shows, in either language.
BRUSH_1 = '骏马奔腾辞旧岁金羊起舞贺新春三开泰吉大财福招进宝桔桃花银柳发'
SERIF_1 = ('發樹丁未羊年十一二三四五六七八九初廿腊正冬月天后就是春节今除夕宜好兆头忌要化解选树挂饰送礼想什么适合这棵全部查生肖上着'
           '只抱元宝的老虎黄梨挞折扇水豚财神福禄寿喜灯笼倒红包鞭炮有余大吉旺来中国结铜钱葫芦醒狮鼓梅花祥云饺子汤圆茶壶發糕鼠牛兔龙蛇马猴鸡狗猪')

text = ''.join(open(f, encoding='utf8').read() for f in sorted(glob.glob(f'{ROOT}/src/**/*.ts', recursive=True) + glob.glob(f'{ROOT}/src/**/*.json', recursive=True)) if '/src/fonts/' not in f)
han = set(re.findall(HAN, text))
# The brush only writes short labels, couplets and lettering.
labels = set(re.findall(HAN, ''.join(re.findall(r"""\b(?:zh|text|zhName)['"]?\s*:\s*['"]([^'"]*)""", text) + re.findall(r'lines: \[([^\]]*)\]', text) + ['恭喜发财大吉大利万事如意平安喜乐旺福寿'])))


def pick(family, weight, chars):
    """One font holding just these characters, gathered from the package's slices."""
    parts = []
    for f in sorted(glob.glob(f'{PKG}/@fontsource/{family}/files/{family}-*-{weight}-normal.woff2')):
        font = TTFont(f); have = {chr(c) for c in font.getBestCmap()} & chars
        if not have: continue
        chars = chars - have
        o = subset.Options(layout_features=[], notdef_outline=True, name_IDs=['*'], drop_tables=['GSUB', 'GPOS', 'BASE', 'STAT', 'prep', 'gasp'], hinting=False)
        s = subset.Subsetter(o); s.populate(text=''.join(have)); s.subset(font); font.flavor = None
        b = io.BytesIO(); font.save(b); b.seek(0); parts.append(b)
    font = merge.Merger().merge(parts)
    if chars: print(f'  {family} has no', ''.join(sorted(chars)))
    return font


def write(font, name):
    font.flavor = 'woff2'; font.save(f'{OUT}/{name}.woff2')
    got = ''.join(sorted(chr(c) for c in font.getBestCmap() if c > 32))
    print(f'{name}: {len(got)} characters, {os.path.getsize(f"{OUT}/{name}.woff2") // 1024} KB')
    return got


def ranges(chars):
    out, run = [], []
    for c in sorted(map(ord, chars)) + [None]:
        if run and c == run[-1] + 1: run.append(c); continue
        if run: out.append(f'U+{run[0]:x}' + (f'-{run[-1]:x}' if len(run) > 1 else ''))
        run = [c]
    return ','.join(out)


face = lambda family, file, chars, extra: f"@font-face {{ font-family: '{family}'; {extra} font-display: swap; src: url('./{file}.woff2') format('woff2'); unicode-range: {ranges(chars)}; }}\n"
css, core = '/* Written by scripts/fonts.py. */\n', {}
for family, pkg, weight, first, everything in (('Huat Brush', 'ma-shan-zheng', 400, set(BRUSH_1), labels), ('Huat Serif', 'noto-serif-sc', 900, set(SERIF_1 + PUNCT), han)):
    key = family.split()[1].lower(); a = write(pick(pkg, weight, first), f'{key}-1'); b = write(pick(pkg, weight, everything - first), f'{key}-2')
    core[key] = a + b
    css += face(family, f'{key}-1', a, f'font-weight: {weight};') + face(family, f'{key}-2', b, f'font-weight: {weight};')

latin = {chr(c) for c in range(32, 127)} | set('\u00a0“”‘’–—…×·°²→') | {c for c in text if 0xa0 <= ord(c) <= 0x2fff}
sans = instancer.instantiateVariableFont(TTFont(f'{PKG}/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2'), {'wght': (450, 900), 'wdth': (62, 108)})
s = subset.Subsetter(subset.Options(layout_features=['kern', 'mark', 'lnum', 'tnum', 'ccmp'], hinting=False, notdef_outline=True, name_IDs=['*'])); s.populate(text=''.join(latin)); s.subset(sans)
css += face('Huat Sans', 'sans-1', write(sans, 'sans-1') + ' \u00a0', 'font-weight: 450 900; font-stretch: 62% 108%;')

open(f'{OUT}/core.css', 'w').write(css)
open(f'{OUT}/core.ts', 'w').write('// Written by scripts/fonts.py: the characters in the small font files.\n' + ''.join(f"export const {k.upper()} = '{v}';\n" for k, v in core.items()))
