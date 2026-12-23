import type { Recipe } from '../sdf/types';
import { classics, plaque } from './classics';
import { zodiac, ZODIAC, type ZodiacId } from './zodiac';

/** Drop a JSON file into ./community and it joins the library. */
const files = import.meta.glob<Recipe>('./community/*.json', { eager: true, import: 'default' });
export const community: Recipe[] = Object.values(files);

export const LIBRARY: Recipe[] = [...classics, ...zodiac, ...community];
export const byId = new Map(LIBRARY.map((r) => [r.id, r]));
export { classics, zodiac, ZODIAC, plaque };
export type { ZodiacId };
