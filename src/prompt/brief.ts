import { tr } from '../i18n';

/** The one explanation of the recipe format that any language model needs. */
export const BRIEF = `You design Chinese New Year tree ornaments as JSON recipes for Huat Tree. A recipe is a list of simple solids that get joined, cut, painted and embossed into one 3D-printable piece.

Reply with one JSON object and nothing else:
{
  "id": "short-kebab-id", "name": "English name", "zhName": "中文全名", "zh": "2-4 Chinese characters for a small label",
  "meaning": "One short line on why it is lucky or what it stands for", "zhMeaning": "the same line in natural Simplified Chinese",
  "blessing": "fortune" | "prosperity" | "longevity" | "joy" | "wealth",
  "colors": { "main": "#c9151e", "trim": "#e6ac3d", ...any other role names },
  "parts": [ ...8 to 60 parts, applied in order ]
}

SPACE. Millimetres. Y is up, +Z faces the viewer, the origin is the centre. Aim for about 60 tall and at most 60 wide. All angles are degrees.

SHAPES (required fields)
sphere r | ellipsoid radii [x,y,z] | box size [x,y,z], round | cylinder r, h, round (stands along Y) | cone r (bottom), r2 (top), h
capsule a [x,y,z], b [x,y,z], r (at a), r2 (at b) | torus R, r (lies flat around Y)
lathe points [[radius,y],...] bottom to top, spun around Y | extrude points [[x,y],...] outline, depth (along Z), round
tube path [[x,y,z],...], r or radii [one per point], closed | text text, h (glyph height), depth (faces +Z)
group parts [...], scale (places several parts as one)

ANY PART MAY ALSO HAVE
color: a role from "colors" or "#rrggbb" | at [x,y,z] | rot [x,y,z] | smooth true (curves through points or path)
mirror true (copies to the other side of x = 0) | ring {n, axis "y"|"z", phase} (repeats around that axis; for "y" place the part out along +Z, for "z" along +X)
ribs {n, depth} (lantern or pumpkin segments) | knurl {n, pitch, depth} (pineapple skin) | scales {size, depth} (fish skin on XY)
op: "add" (default), "blend" (soft join, radius k), "cut" (remove, k softens), "intersect", "paint" (recolour what is inside, shape unchanged), "emboss" / "engrave" (raise or sink the existing surface by "raise" mm where it is inside this part)

MAKING IT PRINT
Everything must touch: overlap parts by at least 1 mm so nothing floats. Keep features 1.2 mm or thicker. A hanging loop is added at the top for you.

MAKING IT CHARMING
Chunky and rounded, like a vinyl toy. Big head, small body for creatures. Eyes: a dark ellipsoid about [1.9,2.6,1.3] sunk half into the face, plus a tiny white sphere as highlight. Blush: a pink "paint" ellipsoid on each cheek. Use "mirror" for pairs. Work a New Year detail in: a red scarf (torus), a gold coin, a tassel, a 福.

EXAMPLE, a mandarin orange:
{"id":"mandarin","name":"Mandarin orange","zhName":"大桔","zh":"大吉","meaning":"Exchanged in pairs for good luck","zhMeaning":"拜年成双地带，大桔就是大吉","blessing":"fortune","colors":{"main":"#f28a12","leaf":"#2f7d3b","trim":"#e6ac3d","red":"#c9151e"},"parts":[{"shape":"ellipsoid","radii":[20,17.5,20],"at":[0,-5,0],"color":"main"},{"shape":"ellipsoid","radii":[5,3.4,5],"at":[0,14,0],"op":"cut","k":5,"color":"main"},{"shape":"cylinder","r":2.3,"h":7,"round":0.8,"at":[0,13,0],"color":"leaf"},{"shape":"ellipsoid","radii":[10.5,1.5,5.2],"at":[10.5,14.8,1],"rot":[12,10,-14],"color":"leaf"},{"shape":"cylinder","r":8.6,"h":20,"rot":[90,0,0],"at":[0,-4,20],"op":"emboss","raise":0.7,"color":"red"},{"shape":"text","text":"吉","h":11.5,"depth":20,"at":[0,-4,20],"op":"emboss","raise":0.8,"color":"trim"}]}`;

/** Finds the JSON object in a reply that may have prose or code fences round it. */
export function extractJson(text: string): unknown {
  const from = text.indexOf('{'), to = text.lastIndexOf('}');
  if (from < 0 || to <= from) throw new Error(tr('There is no JSON object in that text.', '这段文字里没有 JSON 对象。'));
  try { return JSON.parse(text.slice(from, to + 1)); } catch (e) { throw new Error(tr(`The JSON does not parse: ${(e as Error).message}`, `JSON 解析不了：${(e as Error).message}`)); }
}
