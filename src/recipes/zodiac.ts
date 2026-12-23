import type { Part, Recipe } from '../sdf/types';
import { ball, box, curl, cutout, cyl, disc, egg, glyph, hoop, rod, wire } from './kit';

const RED = '#c9151e', GOLD = '#e6ac3d', INK = '#1d1a1a', PINK = '#f4a3a0';

export const ZODIAC = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'] as const;
export type ZodiacId = (typeof ZODIAC)[number];

/** The shared little body: round head, scarf, bell, and a coin held in both paws. */
const body = (o: { chest?: string; hold?: boolean; feet?: string } = {}): Part[] => [
  egg([12.6, 13, 11], [0, -15, 0], 'main'),
  egg([8.5, 9.5, 8], [0, -16.5, 6.5], o.chest ?? 'light', { op: 'paint' }),
  egg([18, 15.6, 15.6], [0, 5, 0.6], 'main', { op: 'blend', k: 3 }),
  egg([4.8, 3.4, 6.2], [6.4, -26, 4.4], o.feet ?? 'main', { mirror: true }),
  hoop(10.2, 2.5, [0, -8.6, 0.6], 'scarf'),
  ...(o.hold === false ? [] : [
    disc(6, 3, [0, -17, 13], 'trim', { round: 0.8 }), box([3.6, 3.6, 20], [0, -17, 13], 'trim', { op: 'cut', round: 0 }),
    rod([10.4, -13, 5], [5.6, -16.4, 13], 3.1, 2.7, 'main', { mirror: true }),
  ]),
];
const eyes = (x = 7.2, y = 5, z = 15.2): Part[] => [
  egg([1.95, 2.7, 1.3], [x, y, z], 'dark', { mirror: true }), ball(0.8, [x - 0.7, y + 1.1, z + 1.1], '#ffffff', { mirror: true }),
];
const blush = (x = 11.6, y = 0): Part => egg([3, 2, 6], [x, y, 11], 'blush', { op: 'paint', mirror: true });
const smile = (y = -0.8, z = 16.6): Part => wire([[-2.6, y, z - 0.3], [-1.3, y - 1.4, z], [0, y - 0.2, z + 0.2], [1.3, y - 1.4, z], [2.6, y, z - 0.3]], 0.62, 'dark');
const pal = (main: string, light: string, extra: Record<string, string> = {}) => ({ main, light, trim: GOLD, scarf: RED, dark: INK, blush: PINK, ...extra });

export const zodiac: Recipe[] = [
  {
    id: 'rat', name: 'Rat', zh: '鼠', blessing: 'wealth', meaning: 'First across the river, on someone else’s back. Quick, thrifty, never short of grain.',
    zhName: '小老鼠', zhMeaning: '搭着牛背第一个过河。机灵又会存粮，家里从不缺米。',
    tags: ['rat', 'mouse', 'mice', '鼠', '老鼠'], colors: pal('#9aa3ad', '#f3ece2'),
    parts: [
      ...body(), disc(8.6, 3.6, [15, 18.5, -1], 'main', { mirror: true, round: 1.4 }), disc(6, 4.6, [15, 18.5, -0.6], 'blush', { mirror: true, round: 1 }),
      egg([6, 4.6, 6], [0, 0, 14], 'light', { op: 'blend', k: 3 }), ball(1.9, [0, 1.8, 19.6], 'blush'), ...eyes(), blush(),
      box([2.6, 3, 1.6], [0, -3.4, 18.4], '#ffffff', { round: 0.4 }),
      wire([[0, -23, -9], [8, -26, -13], [16, -22, -11], [18, -14, -9]], 1.4, 'blush'),
    ],
  },
  {
    id: 'ox', name: 'Ox', zh: '牛', blessing: 'prosperity', meaning: 'Steady and strong. 牛 is also slang for “brilliant”.',
    zhName: '小牛', zhMeaning: '踏实，有力气。再说，“牛”本来就是厉害的意思。',
    tags: ['ox', 'cow', 'bull', 'buffalo', '牛'], colors: pal('#8a5432', '#f4dcc0', { horn: '#f4e6c8' }),
    parts: [
      ...body(), wire([[10, 17, 0], [18, 21, 1], [19, 30, 2]], 3, 'horn', { radii: [3.8, 3.2, 1.2], mirror: true }),
      egg([6.4, 3.4, 2.4], [20.5, 10.5, -1], 'main', { mirror: true, rot: [0, 0, -14] }), egg([4.4, 2, 2.4], [20.6, 10.4, 0.6], 'blush', { mirror: true, rot: [0, 0, -14] }),
      egg([10.4, 6.6, 6.5], [0, -2, 12.6], 'light', { op: 'blend', k: 2 }), egg([1.3, 1.8, 1.6], [4, -0.4, 18.6], 'dark', { mirror: true }), hoop(2.7, 0.8, [0, -4.6, 18.4], 'trim', { rot: [90, 0, 0] }),
      ...eyes(8, 8, 14.2), egg([5, 5, 6], [0, 17, 6], 'light', { op: 'paint' }),
    ],
  },
  {
    id: 'tiger', name: 'Tiger', zh: '虎', blessing: 'fortune', meaning: 'King of the hill. Embroidered on baby shoes to keep trouble away.',
    zhName: '小老虎', zhMeaning: '山中大王。绣在宝宝的虎头鞋上，挡灾保平安。',
    tags: ['tiger', '虎', '老虎'], colors: pal('#f08a24', '#fff4e2'),
    parts: [
      ...body(), ball(6.2, [13.6, 17.4, 0], 'main', { mirror: true }), egg([3.6, 3.6, 4], [13.6, 17.4, 4], 'light', { mirror: true }),
      egg([5.4, 4.2, 4.6], [4, -1, 13.4], 'light', { mirror: true, op: 'blend', k: 1.4 }), egg([2.4, 1.7, 1.6], [0, 2, 18], 'dark'), smile(-1.4, 18), ...eyes(8, 6, 14.6),
      glyph('王', 8.6, [0, 14, 14], 'dark', { op: 'emboss', depth: 16, raise: 0.5 }),
      ...[2, 6.5].map((y, i): Part => egg([5, 1.25, 7], [18, y - 2, 6], 'dark', { op: 'paint', mirror: true, rot: [0, 0, i ? -8 : 8] })),
      ...[-11, -16].map((y): Part => egg([5, 1.2, 9], [13, y, 0], 'dark', { op: 'paint', mirror: true })),
      wire([[0, -24, -9], [9, -25, -13], [15, -18, -12], [14, -11, -11]], 2.3, 'main'), ball(3.2, [14, -10.4, -11], 'dark', { op: 'paint' }),
    ],
  },
  {
    id: 'rabbit', name: 'Rabbit', zh: '兔', blessing: 'longevity', meaning: 'Lives on the moon, pounding the medicine of long life.',
    zhName: '小兔子', zhMeaning: '住在月亮上，天天捣长生不老药。',
    tags: ['rabbit', 'bunny', 'hare', '兔', '兔子'], colors: pal('#fdf7f0', '#ffffff'),
    parts: [
      ...body({ chest: 'main' }), egg([5, 14.5, 3.6], [7, 28, -1], 'main', { mirror: true, rot: [0, 0, -9], op: 'blend', k: 2 }), egg([2.8, 10.5, 2.4], [7, 28.4, 1.6], 'blush', { mirror: true, rot: [0, 0, -9] }),
      egg([1.9, 1.4, 1.4], [0, 2, 16], 'blush'), smile(-0.6, 15.5), ...eyes(), blush(), ball(5, [0, -20, -11.5], 'main'),
    ],
    loop: [0, 20.2, 0],
  },
  {
    id: 'dragon', name: 'Dragon', zh: '龙', blessing: 'prosperity', meaning: 'Brings the rain and the good harvest. The only zodiac animal nobody has met.',
    zhName: '小龙', zhMeaning: '管下雨，也管好收成。十二生肖里，只有它没人见过。',
    tags: ['dragon', '龙', '龍'], colors: pal('#1d9a6c', '#ffe9a8', { horn: '#f2c14e' }),
    parts: [
      ...body(), wire([[7, 18, -1], [10, 25, -2], [9, 32, -3]], 2, 'horn', { radii: [2.8, 2.2, 1.1], mirror: true }), rod([10, 25, -2], [16, 29, -2], 1.8, 1, 'horn', { mirror: true }),
      egg([9.6, 5.8, 7.4], [0, -0.6, 12.6], 'light', { op: 'blend', k: 2.4 }), ball(2.2, [3.6, 3.4, 18], 'main', { mirror: true }), smile(-2.6, 19.4),
      wire([[6, 1, 17.4], [14, 3.4, 18], [20, -1, 15], [25, 3, 13]], 1, 'horn', { radii: [1.4, 1.1, 1, 0.9], mirror: true }),
      ...eyes(8, 8.4, 14.2), egg([4.8, 1.7, 2.6], [8.2, 13, 13], 'horn', { mirror: true, rot: [0, 0, 16] }),
      ...[[0, 21, -2, 3.4], [0, 18.4, -9, 3.2], [0, 11, -14.4, 3], [0, -10, -10.6, 2.8], [0, -17, -11.6, 2.6]].map(([x, y, z, r]): Part => egg([1.8, r + 1.4, r + 1.4], [x, y, z], 'scarf', { rot: [30, 0, 0] })),
      egg([5.4, 3, 1.8], [19.5, 9, -2], 'horn', { mirror: true, rot: [0, 0, 22] }),
      wire([[0, -23, -9], [9, -26, -14], [17, -21, -12], [18, -13, -10]], 2.6, 'main', { radii: [4, 3.2, 2.4, 1.6] }), egg([2, 4, 2], [18, -9.6, -10], 'scarf'),
    ],
    loop: [0, 24.4, -1],
  },
  {
    id: 'snake', name: 'Snake', zh: '蛇', blessing: 'longevity', meaning: 'The little dragon. Sheds its skin and starts the year new.',
    zhName: '小蛇', zhMeaning: '人称“小龙”。蜕一层皮，新年从头来过。',
    tags: ['snake', 'serpent', '蛇'], colors: pal('#6cab3c', '#fbf1b5'),
    parts: [
      hoop(14, 6.4, [0, -22, 0], 'main'), hoop(10.4, 6, [0, -12.6, 0.4], 'main'), wire([[8, -10, 0], [4, -4, 0], [0, 3, 0]], 6, 'main', { op: 'blend', k: 3 }), cyl(9, 16, [0, -20, 0], 'main'),
      wire([[-13, -25, 6], [-20, -26, 9], [-26, -23, 8], [-29, -17, 6]], 3, 'main', { radii: [5, 3.8, 2.4, 1] }),
      ball(3.4, [0, -19, 20], 'trim', { op: 'paint', ring: { n: 10 } }),
      egg([17.4, 14.4, 15], [0, 9, 1], 'main', { op: 'blend', k: 3 }), egg([12, 5.6, 8], [0, 2.6, 11.4], 'light', { op: 'paint' }),
      hoop(7.6, 2.5, [0, -4.6, 0.4], 'scarf'), ...eyes(7.4, 9.4, 14.8), blush(11.8, 4.4), smile(3.6, 15.1),
      rod([0, 1.6, 15], [0, -1, 20.6], 0.95, 0.95, 'scarf'), rod([0, -1, 20.6], [2.4, -2.4, 23], 0.9, 0.75, 'scarf', { mirror: true }),
      ...[0, 1, 2].map((i): Part => egg([4.6 - i, 2, 4], [0, 20.6 - i * 3.6 + i * i * 0.1, 8 + i * 2.6], 'trim', { op: 'paint' })),
    ],
  },
  {
    id: 'horse', name: 'Horse', zh: '马', blessing: 'prosperity', meaning: '马到成功: success the moment the horse arrives.',
    zhName: '小马', zhMeaning: '马到成功：马一到，事就成。',
    tags: ['horse', 'pony', '马', '馬'], colors: pal('#a8602f', '#f8e3c6', { mane: '#3b2016' }),
    parts: [
      ...body({ feet: 'mane' }), egg([3.8, 7.6, 2.8], [10, 21.5, -1], 'main', { mirror: true, rot: [0, 0, -14] }), egg([2.1, 5.2, 2.4], [10, 21.6, 0.8], 'blush', { mirror: true, rot: [0, 0, -14] }),
      egg([9, 8, 8], [0, -1.6, 13], 'light', { op: 'blend', k: 3 }), egg([1.2, 1.7, 1.4], [3.4, 0.4, 20.4], 'dark', { mirror: true }), wire([[-2.6, -4.6, 20], [0, -5.8, 20.4], [2.6, -4.6, 20]], 0.62, 'dark'),
      ...eyes(8.6, 7.6, 13.6),
      ...[[0, 20, 6, 4.6], [0, 21.6, 0, 5], [0, 18.4, -7, 5.4], [0, 11, -12.4, 5.4], [0, 2.6, -14, 5], [0, -5, -12, 4.4]].map(([x, y, z, r]): Part => ball(r, [x, y, z], 'mane', { op: 'blend', k: 1.6 })),
      egg([3.4, 4.6, 3], [0, 14.6, 13.4], 'mane', { rot: [-24, 0, 0], op: 'blend', k: 1.5 }),
      wire([[0, -20, -10], [6, -20, -17], [11, -26, -17]], 3, 'mane', { radii: [3, 4, 1.6] }),
    ],
  },
  {
    id: 'goat', name: 'Goat', zh: '羊', blessing: 'fortune', meaning: '2027’s own animal. 羊 is half of 祥, auspicious, and three goats open a lucky year.',
    zhName: '小羊', zhMeaning: '2027 年的主角。“羊”通“祥”，三羊开泰，大吉大利。',
    tags: ['goat', 'sheep', 'ram', 'lamb', '羊', '山羊', '绵羊', '三羊开泰'], colors: pal('#fff6e6', '#ffffff', { horn: '#dba137', face: '#f7d3ae' }),
    parts: [
      ...body({ chest: 'main', feet: 'horn' }),
      egg([12.6, 11.6, 6], [0, 2.4, 11.4], 'face', { op: 'blend', k: 1 }),
      // Fleece
      ...[[0, 18, 9, 5], [6.4, 17.4, 8, 4.8], [11.6, 14, 7.4, 4.6], [15.4, 8.4, 6, 4.4], [16.4, 1.6, 5.6, 4.2], [14.6, -4.6, 6, 4], [3.4, 20.6, 1, 5.4], [10.6, 18, -1, 5.2]].map(([x, y, z, r]): Part => ball(r, [x, y, z], 'main', { mirror: x > 0, op: 'blend', k: 1.2 })),
      ball(4.2, [0, -13, 10.4], 'main', { ring: { n: 9, phase: 20 }, op: 'blend', k: 1 }), ball(4.4, [0, -20, 9.8], 'main', { ring: { n: 9 }, op: 'blend', k: 1 }),
      // Horns that curl right round
      wire(curl(17.6, 14.6, 0, 7.4, 2, 130, 1.18, -1).map(([x, y], i, a) => [x + i * 0.16, y, 1 + (i / a.length) * 5]), 2.8, 'horn', { radii: Array.from({ length: 12 }, (_, i) => 3.7 - i * 0.2), mirror: true }),
      egg([5, 2.4, 1.8], [19.6, 2.6, 6.6], 'face', { mirror: true, rot: [0, 0, -24] }),
      egg([2, 1.3, 1.3], [0, 1, 17.4], 'blush'), smile(-1.6, 17), ...eyes(6.4, 4.4, 16.3), egg([2.7, 1.8, 6], [9.2, -0.4, 14], 'blush', { op: 'paint', mirror: true }),
      { shape: 'cone', r: 0.8, r2: 2.8, h: 6.4, at: [0, -8.6, 14.4], rot: [-12, 0, 0], color: 'main', round: 0.5 },
    ],
    loop: [0, 25, 2],
  },
  {
    id: 'monkey', name: 'Monkey', zh: '猴', blessing: 'joy', meaning: 'Clever, cheeky, and once stole the peaches of immortality.',
    zhName: '小猴子', zhMeaning: '聪明又调皮，还偷吃过王母娘娘的蟠桃。',
    tags: ['monkey', 'ape', 'wukong', '猴', '猴子', '悟空'], colors: pal('#8c5a35', '#ffdfba'),
    parts: [
      ...body(), ball(6.4, [18.6, 6, -1], 'main', { mirror: true }), ball(4.4, [19.2, 6, 2.4], 'light', { mirror: true }),
      egg([7.4, 7.4, 6], [5, 7, 13], 'light', { mirror: true, op: 'paint' }), egg([10.4, 6.2, 5.4], [0, -1, 12.8], 'light', { op: 'blend', k: 2 }),
      egg([1, 0.8, 1], [1.4, 2, 17.8], 'dark', { mirror: true }), wire([[-3.6, -2, 17.6], [0, -4, 18.2], [3.6, -2, 17.6]], 0.65, 'dark'), ...eyes(6, 7, 15.4), blush(10.6, 1),
      ...[[-2.6, 21.6], [0, 22.8], [2.6, 21.6]].map(([x, y]): Part => egg([2.2, 3.8, 2.2], [x, y, 2], 'main', { rot: [0, 0, -x * 9] })),
      cyl(30, 2.6, [0, 12.6, 0], 'trim', { op: 'emboss', raise: 1 }),
      wire([[0, -23, -9], [10, -26, -13], [19, -21, -12], [20, -13, -11], [15, -11, -11], [14, -15, -11]], 1.9, 'main'),
    ],
  },
  {
    id: 'rooster', name: 'Rooster', zh: '鸡', blessing: 'fortune', meaning: '鸡 sounds like 吉. Up first, and makes sure everyone knows.',
    zhName: '小公鸡', zhMeaning: '“鸡”谐音“吉”。起得最早，还要全世界都知道。',
    tags: ['rooster', 'chicken', 'cock', 'hen', 'bird', '鸡', '雞', '公鸡'], colors: pal('#fffaf0', '#ffffff', { comb: '#d81e27', beak: '#f2a21b', teal: '#12766a' }),
    parts: [
      ...body({ chest: 'main', hold: false, feet: 'beak' }),
      ball(4.4, [0, 21.6, 6], 'comb'), ball(5, [0, 23.4, 0], 'comb'), ball(4.2, [0, 20.8, -6], 'comb'),
      { shape: 'cone', r: 4, r2: 0.7, h: 8, at: [0, 2.6, 18.6], rot: [94, 0, 0], color: 'beak', round: 0.5 }, egg([2.3, 3.6, 2], [1.8, -4, 16], 'comb', { mirror: true }), ...eyes(7.6, 6.4, 14.6), blush(12, 1),
      egg([3.4, 8.4, 7], [12.4, -15, 0], 'trim', { mirror: true, rot: [0, 0, 14] }), egg([3, 5.4, 4.8], [14, -14, 0.4], 'comb', { mirror: true, rot: [0, 0, 14] }),
      ...[[0, 'teal', 9, -21], [7, 'comb', 4, -21], [-7, 'comb', 4, -21], [12, 'trim', -3, -19], [-12, 'trim', -3, -19]].map(([x, c, y, z]): Part =>
        wire([[(x as number) * 0.25, -18, -8], [(x as number) * 0.8, -12, -15], [(x as number) * 1.1, (y as number) - 2, z as number], [(x as number) * 1.35, (y as number) - 6, (z as number) - 5]], 2.6, c as string, { radii: [2.6, 3.2, 3, 1.4] })),
      disc(5, 3, [0, -15, 11.6], 'trim', { round: 0.8 }), glyph('吉', 7, [0, -15, 13.2], 'comb', { depth: 1.6 }),
    ],
  },
  {
    id: 'dog', name: 'Dog', zh: '狗', blessing: 'joy', meaning: '旺旺, says the dog, which happens to mean “prosper, prosper”.',
    zhName: '小狗', zhMeaning: '一开口就是“旺旺”，句句吉利。',
    tags: ['dog', 'puppy', 'shiba', 'corgi', '狗', '旺旺'], colors: pal('#e0a052', '#fff6e6', { patch: '#8b5326' }),
    parts: [
      ...body(), egg([5, 10.4, 3.4], [17, 8.6, 2], 'patch', { mirror: true, rot: [0, -20, 15] }),
      egg([7.6, 5.4, 6.4], [0, -0.6, 13.2], 'light', { op: 'blend', k: 2 }), egg([2.9, 2.1, 2], [0, 2.6, 19], 'dark'), smile(-1.4, 19.2),
      egg([2.2, 3.4, 1.2], [0, -5, 18], '#ef6f77'), egg([5, 5.6, 7], [8, 6.6, 12], 'light', { op: 'paint' }), ...eyes(7.8, 6.6, 14.6),
      wire([[0, -20, -10], [3, -16, -16], [9, -11, -15], [6, -7, -12]], 2.8, 'main', { radii: [3, 3.4, 3, 2.2] }),
    ],
  },
  {
    id: 'pig', name: 'Pig', zh: '猪', blessing: 'wealth', meaning: 'Last to the party, best fed. A full pig is a full house.',
    zhName: '小猪', zhMeaning: '最后一个到，吃得最饱。肥猪拱门，福气进屋。',
    tags: ['pig', 'piggy', 'boar', 'piglet', '猪', '豬'], colors: pal('#f7b2b6', '#ffd9da', { snout: '#ef8a93' }),
    parts: [
      ...body(), cutout([[-5, 0], [5, 0], [1.4, 10]], 3.4, [12.4, 15, 1], 'main', { mirror: true, rot: [16, 0, -30], round: 1.4, smooth: false }), cutout([[-2.6, 1], [2.6, 1], [0.8, 7]], 3.4, [12.6, 15.4, 2.6], 'snout', { mirror: true, rot: [16, 0, -30], round: 0.8, smooth: false }),
      egg([6.6, 5, 4.6], [0, 0.4, 15.4], 'snout'), egg([1.2, 1.9, 1.4], [2.4, 0.6, 19.6], 'dark', { mirror: true }), ...eyes(9, 6.4, 13.8), blush(12.4, -0.6), wire([[-2.6, -5.2, 13], [0, -6.6, 12.6], [2.6, -5.2, 13]], 0.75, 'dark'),
      wire(Array.from({ length: 14 }, (_, i) => [Math.cos(i * 0.9) * 2.6, -19 + Math.sin(i * 0.9) * 2.6, -10 - i * 0.55]), 1.15, 'snout'),
    ],
  },
];
