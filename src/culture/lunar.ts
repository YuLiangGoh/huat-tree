/** Chinese calendar facts, from the Hong Kong Observatory's tables. */
import { FIRST, LUNAR } from './table';

const DAY = 86_400_000;
export interface CivilDate { y: number; m: number; d: number }
const serial = (c: CivilDate) => Math.round(Date.UTC(c.y, c.m - 1, c.d) / DAY);
export const civil = (d: Date): CivilDate => ({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() });
export const FIRST_YEAR = FIRST, LAST_YEAR = FIRST + LUNAR.length - 1;

const row = (y: number) => { const e = LUNAR[Math.min(LUNAR.length - 1, Math.max(0, y - FIRST))]; return { offset: parseInt(e.slice(0, 2), 16), leap: parseInt(e[2], 16), bits: parseInt(e.slice(3), 16) }; };

/** First day of the lunar year that begins in Gregorian year `y`. */
export function newYear(y: number): CivilDate {
  const t = new Date(Date.UTC(y, 0, 1) + row(y).offset * DAY);
  return { y, m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
/** The lunar year a date belongs to, which is the year before for most January dates. */
export const lunarYear = (c: CivilDate): number => (serial(c) >= serial(newYear(c.y)) ? c.y : c.y - 1);

export function lunar(c: CivilDate): { month: number; day: number; leap: boolean } {
  const y = lunarYear(c), { leap, bits } = row(y);
  let left = serial(c) - serial(newYear(y)), i = 0;
  for (; left >= 29 + ((bits >> i) & 1); i++) left -= 29 + ((bits >> i) & 1);
  const isLeap = leap > 0 && i === leap;
  return { month: leap && i >= leap ? i : i + 1, day: left + 1, leap: isLeap };
}

/** The New Year being celebrated or awaited. The season runs until the Lantern Festival on day 15. */
export function season(today: Date): { date: CivilDate; days: number } {
  const c = civil(today), here = newYear(c.y), days = serial(here) - serial(c);
  if (days > -15) return { date: here, days };
  const next = newYear(c.y + 1);
  return { date: next, days: serial(next) - serial(c) };
}

const STEMS = [...'甲乙丙丁戊己庚辛壬癸'], BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'], ANIMALS = [...'鼠牛虎兔龙蛇马羊猴鸡狗猪'];
export const ganzhi = (y: number) => STEMS[(y + 6) % 10] + BRANCHES[(y + 8) % 12];
/** 0 is the Rat. */
export const animalIndex = (lunarYear: number) => (((lunarYear - 4) % 12) + 12) % 12;
export const animalZh = (lunarYear: number) => ANIMALS[animalIndex(lunarYear)];
const DIGITS = [...'十一二三四五六七八九'], MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '腊'];
export function lunarText(date: Date): string {
  const l = lunar(civil(date)), t = Math.floor(l.day / 10), o = l.day % 10;
  const day = l.day === 10 ? '初十' : l.day === 20 ? '二十' : l.day === 30 ? '三十' : ['初', '十', '廿'][t] + DIGITS[o];
  return `${l.leap ? '闰' : ''}${MONTHS[l.month - 1]}月${day}`;
}

/** Days from New Year: name, what happens in English, and in Chinese. */
export const FEST: Record<number, [string, string, string]> = {
  [-1]: ['除夕', 'Reunion dinner tonight', '今天是除夕，今晚吃团圆饭'], [0]: ['初一', 'Happy New Year', '新年好！'], [1]: ['初二', 'Visit the wife’s family', '回娘家'], [2]: ['初三', 'Stay home, avoid quarrels', '赤口，少出门少拌嘴'],
  [4]: ['初五', 'Welcome the God of Wealth', '迎财神'], [6]: ['人日', 'Everyone’s birthday: toss yusheng', '人日，人人过生日，捞鱼生'], [7]: ['初八', 'Back to work, lions at the door', '开工大吉，醒狮上门'], [8]: ['初九', 'Jade Emperor’s birthday', '拜天公'], [14]: ['元宵', 'Lantern Festival', '元宵节，赏灯吃汤圆'],
};
