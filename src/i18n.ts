/**
 * English and Simplified Chinese.
 *
 * Every sentence is written twice, side by side: tr('Undo', '撤销'). There are no keys to look up,
 * and TypeScript will not let either half go missing.
 */
import type { Recipe } from './sdf/types';

export type Lang = 'en' | 'zh';
const KEY = 'huat-tree/lang';

/** `?lang=zh` wins, then the visitor's last choice, then the browser's own language. */
function detect(): Lang {
  if (typeof document === 'undefined') return 'en';
  let saved: string | null = null; try { saved = localStorage.getItem(KEY); } catch { /* private window */ }
  return /^zh/i.test(new URLSearchParams(location.search).get('lang') ?? saved ?? navigator.language) ? 'zh' : 'en';
}
let lang = detect();

export const isZh = () => lang === 'zh';
export const tr = <T>(en: T, zh: T): T => (lang === 'zh' ? zh : en);
export const locale = () => tr('en-GB', 'zh-CN');
export const setLang = (to: Lang) => { lang = to; };

/** Keeps the choice for the next page load. */
export function remember(to: Lang) {
  const url = new URL(location.href); url.searchParams.delete('lang');
  try { localStorage.setItem(KEY, to); } catch { url.searchParams.set('lang', to); }
  history.replaceState(null, '', url);
}

type Named = Pick<Recipe, 'name' | 'zhName'>;
export const nameOf = (r: Named) => tr(r.name, r.zhName || r.name);
/** The name as it reads in the middle of a sentence. */
export const inline = (r: Named) => tr(r.name.toLowerCase(), r.zhName || r.name);
export const storyOf = (r: Pick<Recipe, 'meaning' | 'zhMeaning'>) => tr(r.meaning, r.zhMeaning || r.meaning);
/** A list of quoted words, as each language punctuates it. */
export const listed = (words: string[]) => words.map((w) => `“${w}”`).join(tr(', ', '、'));
