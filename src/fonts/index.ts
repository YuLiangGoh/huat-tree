/** Small font files hold what the app itself says. The full ones are fetched when somebody types something else. */
import { BRUSH, SERIF } from './core';

const known = { brush: new Set(BRUSH), serif: new Set(SERIF) };
/** True if the small file for this font lacks a character in the text. */
export const lacks = (text: string, font: 'brush' | 'serif' = 'serif') => [...text].some((c) => /[\p{Script=Han}\u00a1-\u024f]/u.test(c) && !known[font].has(c));

let rest: Promise<unknown> | undefined;
export const allFonts = () => (rest ??= import('./rest.css').catch(() => { rest = undefined; }));
/** Call with anything a visitor wrote, so that it shows in the right font. */
export const fontsFor = (text: string) => { if (lacks(text)) void allFonts(); };
