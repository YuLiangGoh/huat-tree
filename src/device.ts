/** Phones and tablets get lighter work: the same picture, drawn with less. */
const media = (q: string) => typeof matchMedia === 'function' && matchMedia(q).matches;

export const touch = media('(hover: none) and (pointer: coarse)');
/** Mesh detail for ornaments on the tree, in millimetres. Printed files never use this. */
export const DETAIL = touch ? 1.35 : 0.95;
/** The panel is a sheet at the bottom of the screen. The same query is in style.css. */
export const SHEET = '(max-width: 540px), (max-width: 860px) and (orientation: portrait)';
