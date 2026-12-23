import type { Part, Recipe, Vec3 } from '../sdf/types';
import { ball, bow, box, curl, cutout, cyl, disc, egg, glyph, hoop, rod, spin, tassel, wire } from './kit';

const RED = '#c9151e', GOLD = '#e6ac3d', CREAM = '#fff3dc', INK = '#1d1a1a', LEAF = '#2f7d3b';

/** One direction of the endless knot: a strand that snakes back and forth, weaving over and under. */
function snake(turn: number, phase: number): Vec3[] {
  const gap = 5.2, L = 12.5, path: Vec3[] = [];
  const c = Math.cos(turn), s = Math.sin(turn);
  for (let i = 0; i < 4; i++) {
    const v = (i - 1.5) * gap, dir = i % 2 ? -1 : 1;
    for (let j = 0; j < 4; j++) {
      const u = dir * (j - 1.5) * gap;
      const over = (i + (dir > 0 ? j : 3 - j) + phase) % 2 ? 1.35 : -1.35;
      path.push([u * c - v * s, u * s + v * c, over]);
    }
    if (i < 3) {
      const u = dir * (L + 1.8);
      for (const k of [0.12, 0.5, 0.88]) {
        const vv = v + gap * k, uu = u + (k === 0.5 ? dir * 1.9 : 0);
        path.push([uu * c - vv * s, uu * s + vv * c, 0]);
      }
    }
  }
  return path;
}

const q = Math.PI / 4;

export const classics: Recipe[] = [
  {
    id: 'lantern', name: 'Red lantern', zh: '灯笼', blessing: 'joy',
    meaning: 'Hung in pairs to light the way home for the reunion dinner.',
    zhName: '红灯笼', zhMeaning: '成双挂在门口，给赶回家吃团圆饭的人照路。',
    tags: ['lantern', 'lamp', 'light', '灯', '燈籠', '灯笼', '宫灯'],
    colors: { main: RED, trim: GOLD },
    parts: [
      spin([[9, 17], [17, 13.5], [21, 6], [22, 0], [21, -6], [17, -13.5], [9, -17]], 'main', { ribs: { n: 14, depth: 0.95 } }),
      cyl(10, 3.6, [0, 17.6, 0], 'trim', { round: 1 }), cyl(6.4, 3, [0, 20.4, 0], 'trim', { round: 0.8 }),
      cyl(10, 3.6, [0, -17.6, 0], 'trim', { round: 1 }), cyl(6.4, 3, [0, -20.4, 0], 'trim', { round: 0.8 }),
      ...tassel(-23, 15),
    ],
  },
  {
    id: 'fu', name: 'Upside-down Fu', zh: '倒福', blessing: 'fortune',
    meaning: '福 hung upside down (倒) sounds like “fortune has arrived” (到).',
    zhName: '倒福', zhMeaning: '“福”字倒着贴，就是“福到了”。',
    tags: ['fu', 'fortune', 'luck', 'lucky', 'blessing', 'diamond', 'fook', 'hock', '福', '倒福', '福字'],
    colors: { main: RED, trim: GOLD },
    parts: [
      box([38, 38, 5], [0, 3, 0], 'main', { rot: [0, 0, 45], round: 1.4 }),
      { shape: 'tube', path: [[0, 28.4, 0], [25.4, 3, 0], [0, -22.4, 0], [-25.4, 3, 0]], closed: true, r: 1.9, at: [0, 0, 1.4], color: 'trim' },
      glyph('福', 27, [0, 3, 2.6], 'trim', { rot: [0, 0, 180], depth: 2.8 }),
      ...tassel(-24.5, 11),
    ],
  },
  {
    id: 'ingot', name: 'Gold ingot', zh: '元宝', blessing: 'wealth',
    meaning: 'The boat-shaped yuanbao of old money. Dumplings are folded to match it.',
    zhName: '金元宝', zhMeaning: '从前的真金白银。过年的饺子，就是照着它的样子捏的。',
    tags: ['ingot', 'gold ingot', 'yuanbao', 'sycee', '元宝', '金元宝'],
    colors: { main: '#e9ad33', trim: '#f6cf6a', accent: RED },
    parts: [
      egg([28, 19, 15], [0, 2, 0], 'main'),
      disc(24, 60, [0, 25.5, 0], 'trim', { op: 'cut', k: 1.5 }),
      box([80, 20, 80], [0, -24, 0], 'main', { op: 'cut', k: 2 }),
      egg([12.5, 13, 10.2], [0, 3, 0], 'trim', { op: 'blend', k: 1.4 }),
      glyph('财', 11, [0, -5.5, 13], 'accent', { op: 'emboss', depth: 12, raise: 0.9 }),
    ],
  },
  {
    id: 'angpow', name: 'Ang pow', zh: '红包', blessing: 'wealth',
    meaning: 'The red packet: give it with both hands, and never open it in front of the giver.',
    zhName: '红包', zhMeaning: '双手递，双手接，别当着人家的面拆。',
    tags: ['ang pow', 'angpow', 'ang pao', 'angbao', 'hongbao', 'red packet', 'red envelope', 'lai see', 'packet', 'envelope', '红包', '利是'],
    colors: { main: RED, trim: GOLD, dark: '#a50f18' },
    parts: [
      box([34, 48, 6], [0, 0, 0], 'main', { round: 1.7 }),
      cutout([[-17, 24], [-17, 14], [-9, 8.5], [0, 5.5], [9, 8.5], [17, 14], [17, 24]], 20, [0, 0, 10], 'trim', { op: 'emboss', raise: 0.7, smooth: false }),
      cutout([[-17, 24], [-17, 15.4], [-9, 9.9], [0, 7], [9, 9.9], [17, 15.4], [17, 24]], 20, [0, 0, 10], 'main', { op: 'emboss', raise: 0.6, smooth: false }),
      disc(6.4, 6, [0, 7, 3], 'trim', { round: 0.6 }),
      glyph('吉', 8, [0, 7, 6.1], 'main', { depth: 1.8 }),
      glyph('大吉', 9.5, [0, -13.6, 3], 'trim', { op: 'emboss', raise: 1, depth: 6 }),
      box([26, 0.9, 6], [0, -6.6, 3], 'trim', { op: 'emboss', raise: 0.6, round: 0 }),
      box([26, 0.9, 6], [0, -20.4, 3], 'trim', { op: 'emboss', raise: 0.6, round: 0 }),
    ],
  },
  {
    id: 'firecrackers', name: 'Firecrackers', zh: '鞭炮', blessing: 'joy',
    meaning: 'Noise to scare off Nian the beast, and red paper left on the ground for luck.',
    zhName: '鞭炮', zhMeaning: '噼里啪啦吓跑年兽，留下一地红纸，叫“满堂红”。',
    tags: ['firecracker', 'firecrackers', 'cracker', 'crackers', 'bang', '鞭炮', '炮仗', '爆竹'],
    colors: { main: RED, trim: GOLD, accent: LEAF },
    parts: [
      rod([0, 25, 0], [0, -24, 0], 2.6, 2.2, 'accent'),
      ...[18, 8, -2, -12, -22].flatMap((y, i): Part[] => {
        const ring = { n: 5, phase: i * 36 };
        const tilt: Vec3 = [-16, 0, 0];
        return [
          cyl(3.7, 14, [0, y, 7], 'main', { rot: tilt, ring, round: 0.7 }),
          cyl(3.95, 1.9, [0, y + 4.6, 5.7], 'trim', { rot: tilt, ring, round: 0.3 }),
          cyl(3.95, 1.9, [0, y - 4.6, 8.3], 'trim', { rot: tilt, ring, round: 0.3 }),
        ];
      }),
      cyl(6.2, 4, [0, 27.5, 0], 'trim', { round: 1.2 }),
      rod([0, -26, 0], [1.5, -34, 1], 1.2, 1, 'accent'),
    ],
  },
  {
    id: 'koi', name: 'Leaping koi', zh: '年年有余', blessing: 'prosperity',
    meaning: 'Fish (鱼) sounds like surplus (余): may every year end with some to spare.',
    zhName: '锦鲤', zhMeaning: '“鱼”谐音“余”，年年有余，岁岁宽裕。',
    tags: ['koi', 'fish', 'carp', 'surplus', 'abundance', '鱼', '魚', '鲤鱼', '锦鲤', '年年有余'],
    colors: { main: '#e4421c', light: '#fff1de', trim: GOLD, dark: INK },
    parts: [
      wire([[19, -3, 0], [13, 8, 0], [2, 12.5, 0], [-9, 8, 0], [-15, -3, 0], [-16, -12, 0]], 5, 'main', { radii: [8.6, 11.4, 11.4, 8.6, 5.2, 3], scales: { size: 4.6, depth: 0.75 } }),
      egg([10, 10.5, 9.6], [18.5, -3.5, 0], 'light', { op: 'blend', k: 2, rot: [0, 0, 30] }),
      egg([14, 4.5, 14], [6, 2, 0], 'light', { op: 'paint', rot: [0, 0, 24] }),
      egg([5.5, 5, 12], [21, 4, 0], 'main', { op: 'paint' }),
      cutout([[0, 2], [-9, -4], [-14, -15], [-6, -12], [-1, -17], [5, -12], [13, -13], [6, -4]], 3, [-16, -13, 0], 'trim', { round: 1.1 }),
      cutout([[-12, 0], [-9, 9], [1, 12], [10, 7], [13, -2], [0, 2]], 2.8, [-1, 19, 0], 'trim', { round: 1, rot: [0, 0, 6] }),
      ...[1, -1].flatMap((s): Part[] => [
        ball(2.7, [21.5, -1.5, s * 7.6], 'light'), ball(1.9, [22.3, -1.3, s * 9], 'dark'),
        egg([7.5, 3.8, 1.5], [8, -1.5, s * 10], 'trim', { rot: [s * 30, 0, 40] }),
      ]),
      egg([1.6, 2.7, 3.8], [27.8, -7.5, 0], 'main', { rot: [0, 0, 30] }),
    ],
  },
  {
    id: 'mandarin', name: 'Mandarin orange', zh: '大吉', blessing: 'fortune',
    meaning: 'Always exchanged as a pair. 橘 sounds close to 吉, good luck.',
    zhName: '大桔', zhMeaning: '拜年要成双地带。“桔”谐音“吉”，大桔就是大吉。',
    tags: ['mandarin', 'orange', 'tangerine', 'kumquat', 'kam', 'citrus', '橘', '桔', '柑', '橙', '大吉'],
    colors: { main: '#f28a12', accent: LEAF, trim: GOLD, red: RED },
    parts: [
      egg([20, 17.5, 20], [0, -5, 0], 'main'),
      egg([5, 3.4, 5], [0, 14, 0], 'main', { op: 'cut', k: 5 }),
      cyl(2.3, 7, [0, 13, 0], 'accent', { round: 0.8 }),
      egg([10.5, 1.5, 5.2], [10.5, 14.8, 1], 'accent', { rot: [12, 10, -14] }),
      egg([8.5, 1.5, 4.4], [-8.5, 14.6, -1], 'accent', { rot: [-8, -15, 16] }),
      disc(8.6, 20, [0, -4, 20], 'red', { op: 'emboss', raise: 0.7, round: 0 }),
      glyph('吉', 11.5, [0, -4, 20], 'trim', { op: 'emboss', raise: 0.8, depth: 20 }),
    ],
  },
  {
    id: 'pineapple', name: 'Ong lai pineapple', zh: '旺来', blessing: 'prosperity',
    meaning: 'Ong lai in Hokkien, “prosperity comes”. Rolled through the door of a new home.',
    zhName: '旺来黄梨', zhMeaning: '福建话的黄梨叫“旺来”。搬新家，先滚一个进门。',
    tags: ['pineapple', 'ong lai', 'onglai', '旺来', '凤梨', '黄梨', '菠萝'],
    colors: { main: '#eeb021', accent: LEAF, red: RED, trim: GOLD },
    parts: [
      egg([15.5, 19, 15.5], [0, -9, 0], 'main', { knurl: { n: 11, pitch: 9, depth: 2 } }),
      ...[[7, 13, 17, 3, 0], [7, 9.5, 26, 2.9, 26], [5, 5, 32, 2.6, 8]].map(([n, out, up, r, phase]): Part =>
        rod([0, 7.5, 2.2], [0, up, out], r, 0.9, 'accent', { ring: { n, phase } })),
      rod([0, 8, 0], [0, 35, 0], 3.6, 1, 'accent'),
      hoop(9.4, 1.5, [0, 7, 0], 'red'),
      ...bow([0, 6, 11.4], 1, 'red'),
    ],
  },
  {
    id: 'knot', name: 'Endless knot', zh: '中国结', blessing: 'longevity',
    meaning: 'One cord with no beginning and no end, tied for long life.',
    zhName: '中国结', zhMeaning: '一根绳子编到底，没有头也没有尾，寓意长长久久。',
    tags: ['knot', 'chinese knot', 'endless', 'macrame', '中国结', '盘长', '结'],
    colors: { main: RED, trim: GOLD, accent: '#1f8a70' },
    parts: [
      wire(snake(q, 0), 2.35, 'main', { at: [0, 7, 0] }),
      wire(snake(-q, 1), 2.35, 'main', { at: [0, 7, 0] }),
      { shape: 'tube', path: [[12.5, 7, 0], [18, 11.6, 0], [24, 11, 0], [25.5, 7, 0], [24, 3, 0], [18, 2.4, 0]], closed: true, smooth: true, r: 1.9, color: 'main', mirror: true },
      rod([0, 14, 0], [0, 30, 0], 1.7, 1.7, 'main'), ball(3.6, [0, 28, 0], 'accent'), hoop(2.7, 0.9, [0, 31, 0], 'trim'), hoop(2.7, 0.9, [0, 25.2, 0], 'trim'),
      rod([0, 0, 0], [0, -14, 0], 1.7, 1.7, 'main'), ball(3.6, [0, -14, 0], 'accent'),
      ...tassel(-17, 15, 'main', [-3.7, 0]), ...tassel(-17, 15, 'main', [3.7, 0]),
      rod([-3.7, -16, 0], [3.7, -16, 0], 1.5, 1.5, 'trim'),
    ],
  },
  {
    id: 'coin', name: 'Lucky coin', zh: '铜钱', blessing: 'wealth',
    meaning: 'Round heaven, square earth, and 招财进宝: “bring in wealth and treasure”.',
    zhName: '招财铜钱', zhMeaning: '外圆内方，天圆地方，四面写着“招财进宝”。',
    tags: ['coin', 'cash', 'coins', '铜钱', '钱', '金币', '招财进宝'],
    colors: { main: '#dca032', trim: '#f4cb66', accent: RED },
    parts: [
      disc(22.5, 4, [0, 0, 0], 'main'),
      hoop(21.6, 2.3, [0, 0, 0], 'trim', { rot: [90, 0, 0] }),
      box([15.5, 15.5, 6], [0, 0, 0], 'trim', { round: 0.8 }),
      box([10.5, 10.5, 30], [0, 0, 0], 'main', { op: 'cut', round: 0.3 }),
      glyph('招', 9, [0, 13.6, 2.2], 'accent', { depth: 1.8 }), glyph('财', 9, [0, -13.6, 2.2], 'accent', { depth: 1.8 }),
      glyph('进', 9, [13.6, 0, 2.2], 'accent', { depth: 1.8 }), glyph('宝', 9, [-13.6, 0, 2.2], 'accent', { depth: 1.8 }),
      rod([0, 23, 0], [0, 27, 0], 1.9, 1.9, 'accent'), ball(3.1, [0, 28, 0], 'accent'),
    ],
  },
  {
    id: 'gourd', name: 'Hulu gourd', zh: '葫芦', blessing: 'longevity',
    meaning: 'Hulu sounds like 福禄, fortune and rank. Immortals keep their medicine in it.',
    zhName: '葫芦', zhMeaning: '“葫芦”谐音“福禄”，神仙的仙丹也装在里面。',
    tags: ['gourd', 'hulu', 'calabash', 'bottle', '葫芦', '福禄'],
    colors: { main: '#c8a13a', accent: LEAF, red: RED, trim: GOLD },
    parts: [
      ball(17, [0, -9, 0], 'main'), ball(10.8, [0, 13, 0], 'main', { op: 'blend', k: 7 }),
      wire([[0, 22, 0], [0.5, 27, 0], [3.5, 30.5, 0]], 1.9, 'accent', { radii: [2.6, 1.7, 1.5] }),
      egg([8, 1.4, 4], [-7.5, 25.6, 0], 'accent', { rot: [10, 0, 18] }),
      hoop(8.2, 1.7, [0, 5.4, 0], 'red'), ...bow([0, 5, 10], 1, 'red'),
      glyph('福', 15, [0, -11, 17], 'red', { op: 'emboss', raise: 0.9, depth: 20 }),
    ],
  },
  {
    id: 'lion', name: 'Lion dance head', zh: '醒狮', blessing: 'joy',
    meaning: 'The southern lion eats the greens, spits out luck, and wakes up the street.',
    zhName: '醒狮头', zhMeaning: '南狮采青，吐出好运，把整条街都叫醒。',
    tags: ['lion', 'lion dance', 'lion head', '狮', '狮子', '醒狮', '舞狮'],
    colors: { main: RED, trim: GOLD, light: '#fffaf0', accent: '#16845b', dark: INK },
    parts: [
      egg([21, 18.5, 17], [0, 3, -2], 'main'),
      egg([15, 8, 11], [0, -7, 9], 'main', { op: 'blend', k: 5 }),
      // Mouth
      egg([15.5, 5.6, 13], [0, -11.5, 15], 'dark', { op: 'cut', k: 1.2 }),
      egg([14.5, 4, 11.5], [0, -17.5, 7.5], 'main'),
      egg([9.5, 2.6, 8], [0, -14.4, 10], '#e8536a'),
      box([15, 5, 2.6], [0, -7, 16.9], 'light', { round: 0.9 }),
      // Fur
      ...[0, 26, 52, 78].map((d): Part => ball(3.6, [Math.sin((d * Math.PI) / 180) * 12.6, -20, 7.5 + Math.cos((d * Math.PI) / 180) * 9.6], 'light', { mirror: d > 0 })),
      ball(3.3, [6.5, 14.5, 12.5], 'light', { mirror: true }), ball(3.3, [11.5, 13, 10.5], 'light', { mirror: true }),
      ball(3.1, [16, 10, 7.5], 'light', { mirror: true }), ball(3.4, [1.7, 15, 13.3], 'light', { mirror: true }),
      ball(3.5, [18.4, -9, 5.5], 'light', { mirror: true }), ball(3.5, [19.5, -4, 4], 'light', { mirror: true }), ball(3.2, [17, -13.5, 6], 'light', { mirror: true }),
      // Eyes
      ball(6.4, [8.6, 5.8, 11.6], 'trim', { mirror: true }), ball(5.7, [8.7, 5.6, 13.1], 'light', { mirror: true }),
      ball(3.4, [8, 5, 16.2], 'dark', { mirror: true }), ball(1.15, [6.9, 6.8, 18.9], 'light', { mirror: true }),
      egg([7.4, 2.5, 5.6], [10, 12, 12.4], 'accent', { mirror: true, rot: [18, 0, 24] }),
      // Nose
      egg([5, 3.6, 4], [0, -2, 18.6], 'accent'), ball(1.9, [3.9, -2.8, 19.4], 'trim', { mirror: true }),
      // Horn, mirror, ears, pompoms
      rod([0, 17, 3], [0, 28, -1], 5, 2.4, 'trim', { op: 'blend', k: 3 }),
      disc(4.3, 5, [0, 15.8, 13.6], 'trim', { rot: [68, 0, 0] }), disc(3, 6, [0, 16, 14], '#cfe6ef', { rot: [68, 0, 0] }),
      egg([6, 3.4, 2.4], [19, 14, -2], 'trim', { mirror: true, rot: [0, 0, 38] }), egg([4, 2, 3], [19.4, 14.2, -0.6], 'main', { mirror: true, rot: [0, 0, 38] }),
      rod([11, 17, -2], [14, 25, -2], 0.95, 0.95, 'trim', { mirror: true }), ball(3.4, [14.4, 26.4, -2], 'accent', { mirror: true }),
      ball(3.1, [20.6, 2, 3], 'accent', { mirror: true }),
    ],
    loop: [0, 29.4, -1.4],
  },
  {
    id: 'drum', name: 'Festival drum', zh: '大鼓', blessing: 'joy',
    meaning: 'The heartbeat of the lion dance. Beaten hard to chase the old year out.',
    zhName: '大鼓', zhMeaning: '舞狮的心跳。越敲越响，把旧年赶出门。',
    tags: ['drum', 'drums', '鼓', '大鼓'],
    colors: { main: RED, trim: GOLD, light: '#f7e7c8' },
    parts: [
      spin([[15.5, 11.5], [19, 7], [20.6, 0], [19, -7], [15.5, -11.5]], 'main', { rot: [90, 0, 0] }),
      disc(16.6, 25.5, [0, 0, 0], 'light', { round: 1 }),
      ball(1.25, [17.6, 0, 10], 'trim', { ring: { n: 20, axis: 'z' } }), ball(1.25, [17.6, 0, -10], 'trim', { ring: { n: 20, axis: 'z' } }),
      hoop(3.6, 1, [21.8, -3.4, 0], 'trim', { mirror: true, rot: [90, 0, 0] }), ball(2, [20.6, 0.6, 0], 'trim', { mirror: true }),
      glyph('春', 20, [0, 0, 13], 'main', { depth: 2 }),
      cyl(3, 4, [0, 20.6, 0], 'trim', { round: 1 }),
    ],
  },
  {
    id: 'fan', name: 'Folding fan', zh: '折扇', blessing: 'fortune',
    meaning: 'Fan (扇) sounds like 善, kindness: open it and goodwill spreads.',
    zhName: '折扇', zhMeaning: '“扇”谐音“善”，一打开，善意就散开了。',
    tags: ['fan', '扇', '扇子', '折扇'],
    colors: { main: RED, trim: GOLD, dark: '#4c2415' },
    parts: [
      { shape: 'fan', r: 13, r2: 39, angle: 140, pleats: 14, amp: 1.5, depth: 2.6, at: [0, -14, 0], color: 'main' },
      { shape: 'fan', r: 36, r2: 42, angle: 150, pleats: 14, amp: 1.5, depth: 30, at: [0, -14, 0], color: 'trim', op: 'paint' },
      { shape: 'fan', r: 0, r2: 18, angle: 128, pleats: 7, amp: 0.8, depth: 3, at: [0, -14, 0], color: 'dark' },
      disc(3.6, 7, [0, -14, 0], 'trim', { round: 1 }),
      glyph('福', 15, [0, 11.5, 1.6], 'trim', { depth: 3.6 }),
      ...tassel(-17.5, 10),
    ],
  },
  {
    id: 'plum', name: 'Plum blossom', zh: '梅花', blessing: 'longevity',
    meaning: 'Blooms in the snow before anything else dares. Five petals, five blessings.',
    zhName: '梅花', zhMeaning: '冒着雪第一个开。五片花瓣，正好五福。',
    tags: ['plum', 'blossom', 'flower', 'cherry', 'peach blossom', '梅', '梅花', '桃花', '花'],
    colors: { main: '#ee6a8d', light: '#ffd3dc', trim: GOLD, dark: '#b3244f' },
    parts: [
      egg([11, 10.5, 3.6], [12.2, 0, 0], 'main', { ring: { n: 5, axis: 'z', phase: 90 }, op: 'blend', k: 0.8 }),
      ball(14.5, [0, 0, 17.4], 'light', { op: 'cut', k: 1.5 }),
      egg([5.4, 5.4, 2.6], [0, 0, 1.4], 'dark'),
      rod([2, 0, 2], [9, 0, 5], 0.85, 0.7, 'trim', { ring: { n: 10, axis: 'z', phase: 18 } }), ball(1.45, [9.4, 0, 5.4], 'trim', { ring: { n: 10, axis: 'z', phase: 18 } }),
      ball(2.4, [0, 0, 3.4], 'trim'),
    ],
  },
  {
    id: 'cloud', name: 'Lucky cloud', zh: '祥云', blessing: 'fortune',
    meaning: 'What immortals ride. A cloud on the tree means good news on its way.',
    zhName: '祥云', zhMeaning: '神仙的座驾。树上飘来一朵，好消息就在路上。',
    tags: ['cloud', 'clouds', '云', '雲', '祥云'],
    colors: { main: '#f4f0e6', trim: GOLD },
    parts: [
      disc(9.5, 8, [-13, -2, 0], 'main', { round: 2.5 }), disc(13, 8, [0, 5, 0], 'main', { op: 'blend', k: 2, round: 2.5 }),
      disc(9.5, 8, [13, -2, 0], 'main', { op: 'blend', k: 2, round: 2.5 }), disc(5, 8, [23, -6.5, 0], 'main', { op: 'blend', k: 2, round: 2.5 }),
      disc(5, 8, [-23, -6.5, 0], 'main', { op: 'blend', k: 2, round: 2.5 }), box([46, 6, 8], [0, -8.6, 0], 'main', { op: 'blend', k: 2, round: 2.5 }),
      wire(curl(0, 5, 3.6, 10.5, 1.5, -80, 1.6), 1.15, 'trim'),
      wire(curl(13, -2, 3.6, 7.4, 1.2, 180, 1.35, -1), 1.05, 'trim'), wire(curl(-13, -2, 3.6, 7.4, 1.2, 0, 1.35), 1.05, 'trim'),
      wire([[-24, -9.4, 3.6], [-8, -9.6, 3.6], [8, -9.6, 3.6], [24, -9.4, 3.6]], 1.05, 'trim'),
    ],
  },
  {
    id: 'dumpling', name: 'Smiling dumpling', zh: '饺子', blessing: 'wealth',
    meaning: 'Folded at midnight like little ingots. One in the batch hides a coin.',
    zhName: '笑脸饺子', zhMeaning: '除夕夜里捏的小元宝，其中一个藏着硬币。',
    tags: ['dumpling', 'dumplings', 'jiaozi', 'gyoza', '饺子', '水饺'],
    colors: { main: '#fbeed3', light: '#f3dcb0', dark: INK, blush: '#f3998b' },
    parts: [
      egg([23, 13.5, 12], [0, -4, 0], 'main'),
      ...Array.from({ length: 9 }, (_, i): Part => {
        const a = ((i - 4) * 15.5 * Math.PI) / 180;
        return egg([4.1, 7.4, 2.5], [Math.sin(a) * 23.5, -9 + Math.cos(a) * 18.5, 0], i % 2 ? 'light' : 'main', { rot: [0, 26, (-(i - 4) * 15.5)], op: 'blend', k: 2 });
      }),
      box([60, 20, 60], [0, -26, 0], 'main', { op: 'cut', k: 2 }),
      egg([1.7, 2.3, 1.2], [6, -4, 11.4], 'dark', { mirror: true }), ball(0.65, [5.4, -3.1, 12.5], '#ffffff', { mirror: true }),
      egg([2.6, 1.7, 5], [10.6, -7, 10], 'blush', { op: 'paint', mirror: true }),
      wire([[-2.4, -6.6, 11.6], [0, -8.2, 11.6], [2.4, -6.6, 11.6]], 0.65, 'dark'),
    ],
  },
  {
    id: 'tangyuan', name: 'Tangyuan bowl', zh: '汤圆', blessing: 'joy',
    meaning: 'Round dumplings for a round table: everyone home, nobody missing.',
    zhName: '汤圆', zhMeaning: '圆圆的汤圆，圆圆的桌，一家人一个都不少。',
    tags: ['tangyuan', 'tang yuan', 'glutinous', 'bowl', 'rice ball', '汤圆', '元宵', '碗'],
    colors: { main: '#f6f3ea', blue: '#1f4fa8', pink: '#f7a1b0', light: '#fffdf6', green: '#a9cf8c', dark: INK, soup: '#e9c98b' },
    parts: [
      spin([[8, -17], [9, -14.5], [16, -11], [22, -3], [24, 5]], 'main', { smooth: true }),
      cyl(21.8, 8, [0, 6, 0], 'soup', { op: 'cut' }),
      hoop(23, 1.2, [0, 4.8, 0], 'blue'),
      hoop(19.6, 1.7, [0, -7.4, 0], 'blue', { op: 'paint' }),
      ball(3.2, [0, -1.5, 22.6], 'blue', { op: 'paint', ring: { n: 9 } }),
      ball(8.2, [0, 5, 10.4], 'pink'), ball(8.2, [10.4, 5, -1.5], 'light'), ball(8.2, [-10.4, 5, -1.5], 'green'), ball(7.6, [0, 5.5, -11.4], 'pink'), ball(8.2, [0, 13.4, -0.4], 'light'),
      egg([1, 1.4, 0.8], [2.7, 6.8, 18.2], 'dark', { mirror: true }), wire([[-1.1, 5.2, 18.5], [0, 4.5, 18.6], [1.1, 5.2, 18.5]], 0.45, 'dark'),
      egg([1, 1.4, 0.8], [2.7, 15.2, 7.4], 'dark', { mirror: true }), wire([[-1.1, 13.6, 7.7], [0, 12.9, 7.8], [1.1, 13.6, 7.7]], 0.45, 'dark'),
    ],
  },
  {
    id: 'teapot', name: 'Double-joy teapot', zh: '茶壶', blessing: 'joy',
    meaning: 'Tea for the elders first, then ang pow for the young.',
    zhName: '双喜茶壶', zhMeaning: '先给长辈敬茶，再轮到小辈领红包。',
    tags: ['teapot', 'tea', 'pot', '茶', '茶壶', '囍'],
    colors: { main: RED, trim: GOLD },
    parts: [
      egg([19, 15.5, 19], [0, -5, 0], 'main'), cyl(11, 4, [0, -19.4, 0], 'trim', { round: 1 }),
      wire([[16, -9, 0], [23, -5, 0], [26, 4, 0], [31, 9, 0]], 3, 'main', { radii: [5.4, 3.9, 2.8, 2.5], op: 'blend', k: 3 }), hoop(2.1, 0.9, [31.3, 10, 0], 'trim', { rot: [0, 0, -40] }),
      wire([[-15, 4, 0], [-25, 7, 0], [-29, -3, 0], [-24, -12, 0], [-15, -13, 0]], 2.4, 'main', { op: 'blend', k: 2 }),
      egg([11.5, 5, 11.5], [0, 9.4, 0], 'main'), hoop(11.2, 1.1, [0, 8.6, 0], 'trim'), ball(3.6, [0, 15.6, 0], 'trim'),
      glyph('喜', 14, [0, -5, 18], 'trim', { op: 'emboss', raise: 0.9, depth: 20 }),
    ],
  },
  {
    id: 'mahjong', name: 'Fa cai tile', zh: '發', blessing: 'wealth',
    meaning: '發, get rich. The tile everyone is waiting for at 2 a.m. on New Year’s Eve.',
    zhName: '发财牌', zhMeaning: '發！除夕凌晨两点，全桌人都在等的那一张。',
    tags: ['mahjong', 'tile', 'facai', 'fa cai', 'huat', '麻将', '麻將', '發', '发财', '發財'],
    colors: { main: '#fbf6e8', accent: '#0f7d4f' },
    parts: [
      box([32, 42, 20], [0, 0, 0], 'main', { round: 3.4 }),
      box([60, 60, 20], [0, 0, -13.5], 'accent', { op: 'paint', round: 0 }),
      glyph('發', 27, [0, 0, 10], 'accent', { op: 'engrave', raise: 1, depth: 10, font: 'serif' }),
    ],
  },
  {
    id: 'niangao', name: 'Nian gao', zh: '年糕', blessing: 'prosperity',
    meaning: '年高, higher every year. Also keeps the Kitchen God’s mouth stuck shut.',
    zhName: '年糕', zhMeaning: '年年高升。听说还能粘住灶神爷的嘴。',
    tags: ['niangao', 'nian gao', 'rice cake', 'cake', 'kuih', '年糕', '糕'],
    colors: { main: '#a5521c', accent: '#3f8a3f', red: RED, trim: GOLD },
    parts: [
      spin([[15, -14], [17.5, -12], [19, -5], [20.4, 1]], 'accent', { smooth: true, ribs: { n: 22, depth: 0.7 } }),
      cyl(18.2, 20, [0, 1.6, 0], 'main', { round: 3 }),
      disc(9.2, 14, [0, -1, 16], 'red', { round: 1 }), glyph('年', 13, [0, -1, 22.8], 'trim', { depth: 2.4 }),
      egg([5.6, 3.6, 4.4], [0, 12, 0], 'red'),
    ],
  },
  {
    id: 'tart', name: 'Pineapple tart', zh: '黄梨挞', blessing: 'prosperity',
    meaning: 'The Singapore and Malaysia New Year cookie. Nobody has ever eaten just one.',
    zhName: '黄梨挞', zhMeaning: '新马过年必备的饼，从来没有人只吃一个。',
    tags: ['tart', 'pineapple tart', 'cookie', 'biscuit', '黄梨挞', '凤梨酥', '饼'],
    colors: { main: '#f3c777', accent: '#e8901c', dark: '#c26a12' },
    parts: [
      cyl(18, 9, [0, 0, 0], 'main', { rot: [90, 0, 0], round: 2.4, ribs: { n: 14, depth: 0.8 } }),
      ball(14, [0, 0, 11.5], 'main', { op: 'cut', k: 1 }),
      ball(12, [0, 0, 3.4], 'accent'),
      ...[-6, 0, 6].flatMap((o): Part[] => [
        box([1.5, 40, 40], [o * 0.707, o * 0.707, 10], 'dark', { op: 'engrave', raise: 0.8, rot: [0, 0, 45], round: 0 }),
        box([1.5, 40, 40], [o * 0.707, -o * 0.707, 10], 'dark', { op: 'engrave', raise: 0.8, rot: [0, 0, -45], round: 0 }),
      ]),
    ],
  },
  {
    id: 'caishen', name: 'God of Wealth', zh: '财神', blessing: 'wealth',
    meaning: 'Opens the door on the fifth day. Best to be home when he does.',
    zhName: '财神爷', zhMeaning: '大年初五来敲门，那天最好在家。',
    tags: ['god of wealth', 'caishen', 'cai shen', 'choy san', 'god', '财神', '財神', '财神爷'],
    colors: { main: RED, trim: GOLD, skin: '#ffd9b8', dark: INK, blush: '#f3998b' },
    parts: [
      { shape: 'cone', r: 15.5, r2: 9, h: 24, at: [0, -17, 0], color: 'main', round: 3 },
      hoop(14.6, 1.3, [0, -26.8, 0], 'trim'),
      egg([15, 12.5, 13], [0, 3, 1], 'skin'),
      // Official's hat with its long wings
      cyl(13.6, 7, [0, 11.6, 0], 'dark', { round: 2 }), egg([11, 10, 9.5], [0, 17, -2.5], 'dark'), hoop(13.4, 1.3, [0, 9.2, 0], 'trim'),
      egg([10, 2.7, 1.7], [20, 11.8, -2], 'dark', { mirror: true }), ball(2.6, [0, 15.2, 12.2], 'main'), hoop(3, 0.8, [0, 15.2, 12], 'trim', { rot: [90, 0, 0] }),
      egg([1.6, 2.1, 1], [5.2, 3.5, 13.4], 'dark', { mirror: true }), ball(0.6, [4.7, 4.3, 14.4], '#ffffff', { mirror: true }), egg([2.4, 1.6, 5], [9, 0.4, 11], 'blush', { op: 'paint', mirror: true }),
      rod([1.2, -0.8, 13.8], [7, -3.6, 11.8], 1.15, 0.6, 'dark', { mirror: true }), { shape: 'cone', r: 0.9, r2: 3.6, h: 8, at: [0, -7, 11.4], rot: [-14, 0, 0], color: 'dark', round: 0.5 },
      rod([11, -11, 2], [6.4, -20, 10.5], 4.2, 3.4, 'main', { mirror: true }), ball(2.6, [5.6, -22.4, 12.4], 'skin', { mirror: true }),
      // Ingot in hand
      egg([8.6, 4.2, 4.2], [0, -19.4, 13.4], 'trim'), egg([3.8, 4, 3.2], [0, -16.8, 13.4], '#f6cf6a'), egg([2, 3, 2.6], [7.6, -17.4, 13.4], 'trim', { mirror: true, rot: [0, 0, -30] }),
    ],
  },
];

/** A plaque carrying any text: a surname, a wish, a year. */
export function plaque(text: string): Recipe {
  const n = [...text].length;
  const round = n <= 2;
  const h = n === 1 ? 26 : n === 2 ? 17 : 15;
  const parts: Part[] = round
    ? [
        disc(21, 5, [0, 0, 0], 'main', { round: 1 }), hoop(21, 2.1, [0, 0, 0.6], 'trim', { rot: [90, 0, 0] }),
        glyph(text, h, [0, 0, 2.8], 'trim', { depth: 3 }),
      ]
    : [
        box([Math.min(64, n * h * 0.92 + 9), h + 11, 5], [0, 0, 0], 'main', { round: 2 }),
        glyph(text, Math.min(h, 55 / (n * 0.92)), [0, 0, 2.8], 'trim', { depth: 3 }),
      ];
  return {
    id: `plaque-${text}`, name: `“${text}” plaque`, zh: text, blessing: 'fortune',
    meaning: 'Made from your own words, cut from brush calligraphy.',
    zhName: `“${text}”字牌`, zhMeaning: '你自己的话，用毛笔字刻出来。',
    colors: { main: RED, trim: GOLD }, parts: [...parts, ...(round ? tassel(-24, 13) : [])],
  };
}

export { RED, GOLD, CREAM, INK, LEAF };
