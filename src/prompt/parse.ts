/**
 * Prompt to ornament, with no model and no network.
 * Finds the subject, a companion, colours, finish, proportions and any lettering
 * in English or Chinese, and says plainly which words it did not understand.
 */
import { inline, listed, nameOf, tr } from '../i18n';
import { LIBRARY, plaque } from '../recipes';
import type { FinishId } from '../scene/materials';
import type { Part, Recipe, Vec3 } from '../sdf/types';
import { compile } from '../sdf/compile';

export interface Made { recipe: Recipe; finish: FinishId; notes: string[]; unknown: string[] }

const COLOURS: [RegExp, string][] = [
  [/金边|描金|镶金|配金/g, '#e6ac3d'],   [/\b(red|crimson|scarlet|vermilion)\b|红色|大红|朱红|红(?!包)/g, '#c9151e'], [/\b(orange|tangerine)[- ]colou?red\b|橙色/g, '#f28a12'], [/\b(yellow)\b|黄色|黄(?=\s|的)/g, '#f6c62e'],
  [/\b(green|emerald)\b|绿色?|翠绿/g, '#2b9152'], [/\b(blue|cobalt|navy)\b|蓝色?|青花/g, '#1f4fa8'], [/\b(teal|turquoise|celadon)\b|青色|青瓷/g, '#3fa08e'], [/\b(purple|violet)\b|紫色?/g, '#7a3fa0'],
  [/\b(pink|rose|peach)\b(?! blossom)|粉色?|粉红/g, '#f28ba2'], [/\b(white|ivory|cream)\b|白色?/g, '#fbf6ea'], [/\b(black|ink)\b|黑色?/g, '#26211f'], [/\b(brown|chocolate)\b|棕色?|咖啡色/g, '#7b4a2a'], [/\b(silver|grey|gray)\b|银色?|灰色?/g, '#b9bec4'],
];
const FINISH: [RegExp, FinishId][] = [
  [/\b(jade)\b|翡翠|玉/g, 'jade'], [/\b(porcelain|ceramic|china)\b|陶瓷|瓷/g, 'porcelain'], [/\b(gilded|golden|gold|solid gold|gold leaf)\b|金色|镀金|黄金|纯金|金(?=\s|的)/g, 'gold'],
  [/\b(glowing|glow|lit|light[- ]?up|luminous)\b|发光|发亮/g, 'glow'], [/\b(lacquer(ed)?|glossy|shiny)\b|漆/g, 'lacquer'], [/\b(silk|matte|3d[- ]?printed)\b|丝绸/g, 'silk'],
];
const SHAPE: [RegExp, { stretch?: Vec3; twist?: number }, [string, string]][] = [
  [/\b(chubby|fat|plump|round|chonky|wide)\b|胖|圆圆/g, { stretch: [1.22, 0.92, 1.18] }, ['chubbier', '做胖了一些']], [/\b(tall|skinny|slim|thin|long|slender|elongated)\b|高|瘦|长长/g, { stretch: [0.84, 1.26, 0.84] }, ['taller', '拉高了一些']],
  [/\b(flat|squashed|short|stubby)\b|扁|矮/g, { stretch: [1.12, 0.74, 1.12] }, ['flatter', '压扁了一些']], [/\b(twisted|twisty|swirly|spiral|swirling)\b|扭|旋转/g, { twist: 16 }, ['twisted', '扭出了螺旋']],
];
/** Common romanised surnames in Singapore, Malaysia, Hong Kong and the mainland. */
const SURNAMES: Record<string, string> = {
  goh: '吴', wu: '吴', tan: '陈', chan: '陈', chen: '陈', lim: '林', lin: '林', lam: '林', lee: '李', li: '李', ng: '黄', wong: '黄', huang: '黄', wee: '黄', ong: '王', wang: '王', heng: '王', koh: '许', khoh: '许', xu: '许', hui: '许', chua: '蔡', cai: '蔡', choi: '蔡', teo: '张', chong: '张', cheung: '张', zhang: '张', teoh: '张',
  low: '刘', lau: '刘', liu: '刘', loh: '罗', luo: '罗', law: '罗', yeo: '杨', yang: '杨', yeung: '杨', yong: '杨', toh: '卓', ang: '洪', hong: '洪', sim: '沈', shen: '沈', foo: '符', fu: '傅', chia: '谢', xie: '谢', tse: '谢', tay: '郑', zheng: '郑', cheng: '郑', teh: '郑', soh: '苏', su: '苏', so: '苏', quek: '郭', guo: '郭', kwok: '郭', kuok: '郭',
  zhao: '赵', chiu: '赵', zhou: '周', chow: '周', chew: '周', chiew: '周', sun: '孙', soon: '孙', ma: '马', beh: '马', zhu: '朱', choo: '朱', chu: '朱', hu: '胡', woo: '胡', oh: '胡', he: '何', ho: '何', gao: '高', kao: '高', liang: '梁', leong: '梁', leung: '梁', neo: '梁', song: '宋', tang: '唐', teng: '邓', deng: '邓', han: '韩', hon: '韩', feng: '冯', fung: '冯', pang: '彭', peng: '彭', yap: '叶', ye: '叶', ip: '叶', yip: '叶', seah: '佘', seow: '萧', siew: '萧', xiao: '萧', kang: '江', jiang: '江', kong: '江', lu: '陆', loke: '陆', kwan: '关', guan: '关', poh: '傅', phua: '潘', pan: '潘', poon: '潘', tham: '谭', tam: '谭', ding: '丁', ting: '丁', yu: '余', yee: '余', er: '余', eu: '余', gan: '颜', yan: '颜', yuan: '袁', yuen: '袁', dai: '戴', tai: '戴', chin: '陈', fong: '方', fang: '方', png: '方', pung: '方', shi: '石', sek: '石', bai: '白', peh: '白', kok: '郭', khoo: '邱', khor: '许', qiu: '邱', yau: '邱', zeng: '曾', tsang: '曾', wen: '温', oon: '温', hoon: '云', yun: '云', wan: '温', tong: '汤', thong: '汤', sng: '孙', mok: '莫', mo: '莫', kwek: '郭', lai: '赖', loi: '吕', lui: '吕', loo: '吕', chai: '蔡',
};
const CJK = /\p{Script=Han}/u;
const STOP = new Set('a an the of and with on in at to for me my our your his her its their that which is are be one some very really please make create design generate draw build give want like would i we you it this small little tiny mini big large huge giant cute beautiful pretty lovely nice kawaii adorable happy lucky festive traditional chinese new year cny ornament ornaments decoration bauble charm figurine figure toy style themed theme colored coloured color colour shape shaped says saying say reading reads word words character characters letter letters text written surname family name named holding carrying hold carries riding rides sitting standing wearing beside next near by from has have having inside front back top bottom under over full year animal zodiac hanging hang tree 3d printable print something looking look looks made out as'.split(' '));

// ---------- Chinese ----------

/** Greetings people ask to have written on things. Taken out first, so 发财 in one is not read as a mahjong tile. */
const GREETINGS = '恭喜发财 恭喜發財 新年快乐 新年快樂 春节快乐 新春大吉 羊年大吉 大吉大利 年年有余 年年有餘 万事如意 萬事如意 心想事成 身体健康 身體健康 龙马精神 龍馬精神 步步高升 招财进宝 招財進寶 三羊开泰 三羊開泰 四季平安 岁岁平安 歲歲平安 出入平安 一帆风顺 一帆風順 五福临门 五福臨門 吉祥如意 大展宏图 大展鴻圖 生意兴隆 生意興隆 财源广进 財源廣進 财源滚滚 马到成功 馬到成功 阖家欢乐 花开富贵 花開富貴 金玉满堂 金玉滿堂 鸿运当头 鴻運當頭 喜气洋洋 迎春接福 好事成双 百年好合 福如东海 寿比南山 一路发 我要发'.split(' ');
/** Made only of these, a leftover is meant as lettering. Anything else is a thing the maker does not know. */
const LUCKY = /^[福禄祿寿壽喜囍财財發发旺吉祥瑞安康乐樂宁寧泰丰豐顺順富贵貴荣榮华華春和美满滿利兴興隆平健鸿鴻运運好年新气氣]+$/;
/** Tags that are greetings as much as things: in 福字灯笼 the lantern is the thing. */
const WRITTEN = /^(福字?|發|发财|發財|大吉|旺来|福禄|旺旺|囍)$/;
const MEASURE = '[个個只隻条條头頭盏盞匹架辆艘朵棵颗座把台件幅张块串对對双枚盘碗顶位尊副套]';
const FLUFF = /开心|高兴|快乐|可爱|漂亮|美丽|帅气|呆萌|萌萌|Q版|卡通|传统|中国风|中式|古典|喜庆|热闹|迷你|超级|非常|特别|过年|新年|新春|春节|农历|生肖|挂饰|挂件|装饰品?|摆件|造型|形状|样子|款式/gi;
const SPLIT = new RegExp(`请|帮我|给我|我想要|我要|来一?|设计|生成|制作|做成?|[一两二三几]${MEASURE}|上面|里面|下面|旁边|手里|头上|身上|正在|姓氏|的|与|着|[，。、！,.!]`, 'g');
/** Small words that mean nothing on their own, but may be part of a name such as 大闸蟹. */
const LONE = /^[大小个只条上里下中字带色姓家有在会很用拿抱骑戴坐站趴躺踩捧提举穿写刻印画和又把被给跟子]+$/;
const SURNAME_ZH = new Set([...Object.values(SURNAMES), '欧阳', '司徒', '上官', '诸葛', '歐陽', '陳', '黃', '張', '劉', '楊', '吳', '葉', '鄭', '謝', '許', '蘇', '趙', '孫', '馮', '鄧', '羅', '蕭', '陸']);
const zhLeft = (s: string) => (s.match(/\p{Script=Han}+/gu) ?? []).flatMap((run) => run.split(SPLIT)).map((w) => w.replace(/^[穿戴拿抱骑有会在用](?=..)/, '')).filter((w) => w && !LONE.test(w));
/** “请做一架飞机” is a request for 飞机. */
const zhThing = (s: string) => s.replace(new RegExp(`^(请|帮我|给我|我想要|我要|来|设计|生成|制作|做|画)*([一两二三几]?${MEASURE})?`), '').replace(/的$/, '');

export const boundsOf = (parts: Part[], colors: Record<string, string>) => { const f = compile({ parts, colors }); return { lo: f.min.map((v) => v + 1.5), hi: f.max.map((v) => v - 1.5) }; };
/** Swap colour names for literal colours so two recipes can share one palette. */
const literal = (parts: Part[], c: Record<string, string>): Part[] => parts.map((p) => ({ ...p, ...(p.color ? { color: c[p.color] ?? p.color } : { color: Object.values(c)[0] }), ...(p.parts ? { parts: literal(p.parts, c) } : {}) }));

interface Hit { recipe: Recipe; at: number; len: number }
const TAGS = new Set(LIBRARY.flatMap((r) => r.tags ?? []));
function subjects(text: string): Hit[] {
  const hits: Hit[] = [];
  for (const recipe of LIBRARY) for (const tag of [...(recipe.tags ?? []), recipe.name.toLowerCase(), recipe.zh, recipe.zhName]) {
    if (!tag) continue;
    const re = CJK.test(tag) ? new RegExp(tag, 'g') : new RegExp(`\\b${tag.replace(/[^\w\s-]/g, '.')}(?:s|es)?\\b`, 'g');
    for (const m of text.matchAll(re)) hits.push({ recipe, at: m.index, len: m[0].length });
  }
  // Longest match wins where they overlap: "lion dance" over "lion".
  hits.sort((a, b) => b.len - a.len || a.at - b.at);
  const kept: Hit[] = [];
  for (const h of hits) if (!kept.some((k) => h.at < k.at + k.len && k.at < h.at + h.len)) kept.push(h);
  return kept.sort((a, b) => a.at - b.at);
}

const ANIMALS = new Set(['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig']);

/** Slides a piece along `dir` until it is properly sunk into the rest, so nothing prints loose. */
function settle(base: Part[], piece: Part, dir: Vec3): Part {
  const A = compile({ parts: base, colors: {} }), B = compile({ parts: [piece], colors: {} }), inside: Vec3[] = [], step = 1.7;
  for (let x = B.min[0]; x < B.max[0]; x += step) for (let y = B.min[1]; y < B.max[1]; y += step) for (let z = B.min[2]; z < B.max[2]; z += step) if (B.eval(x, y, z) < -0.7) inside.push([x, y, z]);
  for (let s = 0; s < 45; s++) {
    let hits = 0;
    for (const p of inside) if (A.eval(p[0] + dir[0] * s, p[1] + dir[1] * s, p[2] + dir[2] * s) < -0.9 && ++hits > 5) { const a = piece.at!; return { ...piece, at: [a[0] + dir[0] * s, a[1] + dir[1] * s, a[2] + dir[2] * s] }; }
  }
  return piece;
}

function join(main: Recipe, prop: Recipe, how: 'hold' | 'ride' | 'wear' | 'beside'): Recipe {
  const parts = literal(main.parts, main.colors), m = boundsOf(main.parts, main.colors), inner = literal(prop.parts, prop.colors), p = boundsOf(prop.parts, prop.colors);
  const tall = p.hi[1] - p.lo[1], wide = p.hi[0] - p.lo[0], cy = (p.lo[1] + p.hi[1]) / 2, cx = (p.lo[0] + p.hi[0]) / 2, cz = (p.lo[2] + p.hi[2]) / 2;
  let scale = 0.4, at: Vec3 = [0, 0, 0], out = parts;
  if (how === 'hold') {
    // The animals already hold a coin between their paws: put the new thing there.
    const paws = ANIMALS.has(main.id) || main.id === 'caishen';
    scale = Math.min(20 / tall, 22 / wide);
    at = paws ? [0, -15.5, 14.5 + ((p.hi[2] - p.lo[2]) * scale) / 2 - 3] : [0, m.lo[1] + (tall * scale) / 2 + 1, m.hi[2] + ((p.hi[2] - p.lo[2]) * scale) / 2 - 5];
    if (main.id === 'snake') at = [0, -13, 20];
  } else if (how === 'ride') {
    scale = Math.min(1.25, Math.max(0.6, ((m.hi[0] - m.lo[0]) * 1.05) / wide));
    const sink = prop.id === 'tangyuan' ? 12 : prop.id === 'cloud' ? 15 : 6;
    at = [0, m.lo[1] - (tall * scale) / 2 + sink * scale, 0];
    if (prop.id === 'cloud') { const lift: Part = { shape: 'box', size: [40, 7, 22], at: [0, m.lo[1] - 1, 0], round: 3.4, color: prop.colors.main }; out = [...parts, lift]; }
  } else if (how === 'wear') { scale = 0.5; at = [0, m.hi[1] + (tall * scale) / 2 - 5, 0]; }
  else { scale = 0.7; at = [m.hi[0] + (wide * scale) / 2 - 4, m.lo[1] + (tall * scale) / 2, 2]; }
  const group: Part = { shape: 'group', parts: inner, scale, at: [at[0] - cx * scale, at[1] - cy * scale, at[2] - cz * scale] };
  return { ...main, parts: [...out, settle(out, group, { hold: [0, 0, -1], ride: [0, 1, 0], wear: [0, -1, 0], beside: [-1, 0, 0] }[how] as Vec3)], ...(how === 'ride' && main.loop ? { loop: main.loop } : {}) };
}

/** When it cannot help, `letters` is what could be cut as calligraphy instead. */
export function parsePrompt(raw: string): Made | { error: string; unknown: string[]; letters?: string } {
  let text = ` ${raw.toLowerCase().replace(/[’‘]/g, "'").trim()} `;
  const notes: string[] = [], original = raw.trim();
  if (!original) return { error: tr('Describe an ornament first, like “a jade rabbit on a cloud”.', '先描述一个挂饰，比如“云上的玉兔”。'), unknown: [] };

  // Lettering: anything in quotes, or after "says".
  let words = '';
  const quoted = raw.match(/["“”「『]([^"“”」』]{1,12})["“”」』]/);
  if (quoted) { words = quoted[1].trim(); text = text.replace(quoted[0].toLowerCase(), ' '); }
  const fam = text.match(/\b(?:surname|family name|last name)\s+(?:is\s+)?([a-z]+)\b/) ?? text.match(/\b(?:the\s+)?([a-z]+)\s+(?:family|surname)\b/);
  if (!words && fam && SURNAMES[fam[1]]) { words = SURNAMES[fam[1]]; text = text.replace(fam[0], ' '); const n = fam[1][0].toUpperCase() + fam[1].slice(1); notes.push(tr(`${n} is most often ${words}. If yours is written differently, type the character itself.`, `${n} 多半是“${words}”。如果写法不同，直接输入那个字就行。`)); }
  const says = text.match(/(?:\b(?:says?|saying|reads?|reading|with the (?:word|character)s?|written)\b|[写刻印寫][着著上有了]?)\s*(\p{Script=Han}{1,8}?)字?(?=的|[^\p{Script=Han}])/u);
  if (!words && says) { words = says[1]; text = text.replace(says[0], ' '); }
  const zhName = text.match(/姓\s*([\p{Script=Han}])/u) ?? text.match(/([\p{Script=Han}])(?:氏|家(?![\p{Script=Han}]))/u) ?? text.match(/\bsurname\s+([\p{Script=Han}]{1,2})/u);
  if (!words && zhName) { words = zhName[1]; text = text.replace(zhName[0], ' '); }
  const greeting = GREETINGS.find((g) => text.includes(g));
  if (!words && greeting && (!TAGS.has(greeting) || subjects(text.replace(greeting, ' ')).length)) { words = greeting; text = text.replace(greeting, ' '); }
  const solid = raw.replace(/[\s!！。，,]/g, '');
  if (!words && [...solid].length > 1 && [...solid].length <= 8 && LUCKY.test(solid) && !TAGS.has(solid)) { words = solid; text = ' '; }
  // 青花 is a colour scheme, not a flower. 黑金 is black with gold, not gold all over.
  text = text.replace(/青花/g, '白色蓝色').replace(/([红黑蓝绿白紫粉])金色?(?!元宝|桔)/g, '$1色金边').replace(/金色?的?元宝/g, '元宝').replace(FLUFF, ' ');

  let found = subjects(text);
  if (found.length > 1) {
    // In Chinese the thing being described comes last: 抱着元宝的老虎, 云上的玉兔. But not in 龙抱着金色的元宝.
    const [a, b] = found.slice(-2), gap = text.slice(a.at + a.len, b.at), word = text.slice(a.at, a.at + a.len);
    if (WRITTEN.test(word) && /^字?的?$/.test(gap)) { words ||= word.replace(/字$/, ''); found = found.filter((h) => h !== a); text = text.slice(0, a.at) + ' '.repeat(a.len) + text.slice(a.at + a.len); }
    else if (/^\s*(上面|上|里面|里|旁边|旁|中)?的/.test(gap) || (/[抱拿骑戴坐站趴躺踩捧提举]/.test(text.slice(0, found[0].at)) && text.slice(found[0].at, b.at).includes('的'))) found = [b, ...found.slice(0, -1)];
  }
  let rest = text;
  for (const h of found) rest = rest.slice(0, h.at) + ' '.repeat(h.len) + rest.slice(h.at + h.len);

  const colours: { hex: string; at: number }[] = [];
  let finish: FinishId | undefined;
  for (const [re, f] of FINISH) for (const m of rest.matchAll(re)) { if (!(f === 'gold' && /\band gold(en)?\b|\bgold (trim|accents?|details?)\b|\bwith gold\b/.test(rest))) finish = f; else colours.push({ hex: '#e6ac3d', at: m.index }); }
  for (const [re, hex] of COLOURS) for (const m of rest.matchAll(re)) colours.push({ hex, at: m.index });
  colours.sort((a, b) => a.at - b.at);
  let stretch: Vec3 | undefined, twist: number | undefined;
  for (const [re, w, label] of SHAPE) if (re.test(rest)) { re.lastIndex = 0; if (w.stretch) stretch = w.stretch; if (w.twist) twist = w.twist; notes.push(tr(`Made it ${label[0]}`, label[1])); }

  for (const [re] of [...FINISH, ...COLOURS, ...SHAPE]) { re.lastIndex = 0; rest = rest.replace(re, ' '); }
  rest = rest.replace(/\b(trim|accents?|details?|bamboo)\b/g, (w) => (w === 'bamboo' ? w : ' '));
  let han = zhLeft(rest);
  if (!words && han.length && han.join('').length <= 8 && (LUCKY.test(han.join('')) || (han.length === 1 && SURNAME_ZH.has(han[0])))) { words = han.join(''); han = []; }
  const unknown = [...new Set(rest.replace(/[^\p{L}\s'-]/gu, ' ').split(/\s+/).filter((w) => w.length > 1 && !CJK.test(w) && !STOP.has(w))), ...han];

  let recipe: Recipe;
  if (!found.length) {
    if (!words) {
      const cut = CJK.test(original) ? zhThing(solid) : original;
      return { error: unknown.length ? tr(`The built-in maker doesn’t know ${listed(unknown.slice(0, 3))}.`, `内置工坊还不会做${listed(unknown.slice(0, 3))}。`) : tr('Name a thing to make, such as a lantern, a koi or a tiger.', '说说想做什么，比如灯笼、锦鲤或老虎。'), unknown, ...(cut && [...cut].length <= 8 ? { letters: cut } : {}) };
    }
    recipe = plaque(words);
    notes.push(tr(`Cut “${words}” from brush calligraphy`, `用毛笔字刻了“${words}”`));
  } else {
    const main = found[0].recipe, prop = found.find((h) => h.recipe.id !== main.id);
    recipe = { ...main };
    if (prop) {
      const first = Math.min(found[0].at, prop.at), last = Math.max(found[0].at, prop.at), between = found[0].at < prop.at ? text.slice(first, last) : text.slice(0, last), after = text.slice(first);
      const how = /\b(on|riding|rides|in|inside|atop|over|sitting|standing)\b|[骑坐站趴躺踩]|[上里](面|的)/.test(between) || /在.*[上里](?!的?\p{Script=Han})/u.test(after) ? 'ride' : /\b(wearing|hat|crown)\b/.test(after) || /戴/.test(text) ? 'wear' : /\b(beside|next to|near)\b|旁/.test(between) || /旁/.test(after) ? 'beside' : 'hold';
      recipe = join(main, prop.recipe, how);
      const A = nameOf(main), B = inline(prop.recipe), grips = ANIMALS.has(main.id) || main.id === 'caishen';
      notes.push({ hold: tr(`${A} holding ${B}`, grips ? `${A}抱着${B}` : `${A}配${B}`), ride: tr(`${A} on ${B}`, ANIMALS.has(prop.recipe.id) || prop.recipe.id === 'koi' ? `${A}骑着${B}` : `${A}坐在${B}上`), wear: tr(`${A} wearing ${B}`, `${A}头顶${B}`), beside: tr(`${A} beside ${B}`, `${A}挨着${B}`) }[how]);
      const extra = found.filter((h) => h.recipe.id !== main.id && h.recipe.id !== prop.recipe.id);
      if (extra.length) notes.push(tr(`Two things per ornament, so ${inline(extra[0].recipe)} was left off`, `一个挂饰最多放两样东西，${inline(extra[0].recipe)}先不加`));
    }
    if (words) {
      const slot = recipe.parts.findIndex((p) => p.shape === 'text' && p.op !== 'engrave');
      if (slot >= 0) { const p = recipe.parts[slot], n = [...words].length; recipe = { ...recipe, parts: recipe.parts.map((q, i) => (i === slot ? { ...p, text: words, h: n > 1 ? (p.h ?? 12) * Math.max(0.4, 1.25 / n) : p.h } : q)).filter((q, i) => i === slot || q.shape !== 'text' || recipe.id === 'coin') }; }
      else { const b = boundsOf(recipe.parts, recipe.colors), n = [...words].length, h = Math.min(20, ((b.hi[0] - b.lo[0]) * 0.62) / Math.max(1, n * 0.95)); recipe = { ...recipe, parts: [...recipe.parts, { shape: 'text', text: words, h, depth: 80, at: [0, main.id === 'lantern' ? 0 : (b.lo[1] + b.hi[1]) / 2, 40], op: 'emboss', raise: 1, color: recipe.colors.trim && !ANIMALS.has(main.id) ? 'trim' : '#c9151e' }] }; }
      notes.push(tr(`Lettered “${words}”`, `写上了“${words}”`));
    }
  }
  if (colours.length) {
    const roles = Object.keys(recipe.colors), c = { ...recipe.colors, [roles[0]]: colours[0].hex };
    const second = roles.includes('trim') ? 'trim' : roles[1];
    if (colours[1] && second) c[second] = colours[1].hex;
    if (found.length && recipe.parts.some((p) => p.shape === 'group')) { const from = found[0].recipe.colors[roles[0]]; recipe = { ...recipe, parts: recipe.parts.map((p) => (p.color === from ? { ...p, color: colours[0].hex } : p)) }; }
    recipe = { ...recipe, colors: c };
  }
  if (unknown.length) notes.push(tr(`Skipped ${listed(unknown.slice(0, 3))}: not something the built-in maker knows`, `内置工坊不认识${listed(unknown.slice(0, 3))}，先略过了`));
  // Your own words are the name in both languages.
  const name = original.length > 44 ? `${original.slice(0, 43)}…` : original;
  return {
    recipe: { ...recipe, id: `my-${hash(original + JSON.stringify(recipe.parts))}`, name: name[0].toUpperCase() + name.slice(1), zhName: name, ...(stretch ? { stretch } : {}), ...(twist ? { twist } : {}) },
    finish: finish ?? 'lacquer', notes, unknown,
  };
}
export function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
