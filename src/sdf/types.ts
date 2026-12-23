/**
 * The ornament recipe format.
 *
 * A recipe is plain JSON. Units are millimetres, Y is up, +Z is the front, and
 * a typical ornament is about 60 mm tall and centred on the origin. Parts are
 * applied in order, each one adding to, cutting or painting what came before.
 */
export type Vec2 = [number, number];
export type Vec3 = [number, number, number];

export type ShapeName =
  | 'sphere' // r
  | 'ellipsoid' // radii [x,y,z]
  | 'box' // size [x,y,z], round
  | 'cylinder' // r, h, round (along Y)
  | 'cone' // r (bottom), r2 (top), h (along Y)
  | 'capsule' // a, b, r, r2
  | 'torus' // R, r (ring lies flat, around Y)
  | 'lathe' // points [[radius, y], ...] spun around Y
  | 'extrude' // points [[x, y], ...] outline, depth along Z, round
  | 'tube' // path [[x,y,z], ...], r or radii, closed
  | 'text' // text, h (glyph height), depth
  | 'fan' // r (inner), r2 (outer), angle, pleats, amp, depth
  | 'group'; // parts, scale: a nested recipe placed as one piece

/**
 * add      join as a hard union
 * blend    join with a soft fillet of radius k
 * cut      remove (k softens the edge)
 * intersect keep only what is inside this part
 * paint    recolour whatever is inside this part, geometry unchanged
 * emboss   raise the existing surface by h where it is inside this part
 * engrave  sink the existing surface by h where it is inside this part
 */
export type Op = 'add' | 'blend' | 'cut' | 'intersect' | 'paint' | 'emboss' | 'engrave';

export interface Part {
  shape: ShapeName;
  op?: Op;
  /** Role from `colors` ("main", "trim", ...) or a #rrggbb value. */
  color?: string;
  at?: Vec3;
  /** Degrees, applied X then Y then Z. */
  rot?: Vec3;
  /** Blend radius for blend / cut. */
  k?: number;
  /** Height of an emboss, depth of an engrave. */
  raise?: number;
  /** Repeat mirrored across x = 0. */
  mirror?: boolean;
  /** Repeat n times around an axis through the origin. */
  ring?: { n: number; axis?: 'y' | 'z'; phase?: number };
  /** Bulging segments around the part's own Y axis, like a lantern or pumpkin. */
  ribs?: { n: number; depth: number };
  /** Diamond bumps around the part's own Y axis, like a pineapple. */
  knurl?: { n: number; pitch: number; depth: number };
  /** Overlapping fish scales on the XY plane. */
  scales?: { size: number; depth: number };

  r?: number;
  r2?: number;
  R?: number;
  h?: number;
  radii?: number[];
  size?: Vec3;
  round?: number;
  a?: Vec3;
  b?: Vec3;
  points?: Vec2[];
  path?: Vec3[];
  /** Run a smooth curve through points / path instead of straight lines. */
  smooth?: boolean;
  closed?: boolean;
  depth?: number;
  text?: string;
  /** Text only: "brush" (default) or "serif". */
  font?: 'brush' | 'serif';
  angle?: number;
  pleats?: number;
  amp?: number;
  /** Group only. */
  parts?: Part[];
  scale?: number;
}

export type Blessing = 'fortune' | 'prosperity' | 'longevity' | 'joy' | 'wealth';

export interface Recipe {
  id: string;
  name: string;
  zh: string;
  /** One line: why it belongs on a New Year tree. */
  meaning: string;
  /** The same two in Chinese: a full name for lists and sentences, where `zh` is only a short label. */
  zhName?: string;
  zhMeaning?: string;
  blessing: Blessing;
  colors: Record<string, string>;
  parts: Part[];
  /** Stretch the finished shape along each axis, and twist it (degrees per 10 mm of height). */
  stretch?: Vec3;
  twist?: number;
  /** Where the hanging loop goes. Found automatically when left out. */
  loop?: Vec3 | false;
  /** English and Chinese words that should find this recipe. */
  tags?: string[];
}

/** A rasterised glyph as a signed distance grid, in units of glyph height. */
export interface GlyphField {
  w: number;
  h: number;
  /** Width / height of the drawn text. */
  aspect: number;
  data: Float32Array;
}
export type GlyphMap = Record<string, GlyphField>;

export const glyphKey = (text: string, font: Part['font'] = 'brush') => `${font}:${text}`;

export interface BuildOptions {
  /** Voxel edge in mm. Smaller is finer. */
  voxel: number;
  /** Uniform scale from recipe units to millimetres. */
  scale?: number;
  loop?: boolean;
  flatBase?: boolean;
  /** Hollow it out so a fairy light fits inside. */
  hollow?: boolean;
  wall?: number;
  /** Also run the print checks. */
  analyze?: boolean;
}

export interface PrintReport {
  watertight: boolean;
  openEdges: number;
  solids: number;
  volumeMm3: number;
  areaMm2: number;
  size: Vec3;
  baseAreaMm2: number;
  overhangPct: number;
  thinnestMm: number;
  triangles: number;
}

export interface MeshData {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
  /** Palette index per vertex. */
  colors: Uint8Array;
  /** Palette index per triangle. */
  triColors: Uint8Array;
  /** Colour roles or hex values, indexed by the arrays above. */
  palette: string[];
  /** Point the string ties to, in recipe units. */
  hook: Vec3;
  /** Whether there was room inside to hollow it out. */
  hollow: boolean;
  min: Vec3;
  max: Vec3;
  report?: PrintReport;
}
