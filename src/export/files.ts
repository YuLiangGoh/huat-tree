/** STL, 3MF and a zip of the whole tree. Printers want Z up, so everything is stood up on the way out. */
import { strToU8, Zip, ZipDeflate, zipSync } from 'fflate';
import { tr } from '../i18n';
import type { MeshData, PrintReport } from '../sdf/types';

export function toSTL(m: MeshData, title = 'Huat Tree'): Uint8Array<ArrayBuffer> {
  const { positions: P, indices: I } = m, n = I.length / 3, out = new Uint8Array(84 + n * 50), v = new DataView(out.buffer), base = m.min[1];
  // Header is ASCII, and must not start with "solid" or some slicers read it as a text STL.
  const head = `Huat Tree ornament: ${title}`.replace(/[^\x20-\x7e]/g, '').slice(0, 79);
  for (let i = 0; i < head.length; i++) out[i] = head.charCodeAt(i);
  v.setUint32(80, n, true);
  for (let t = 0, o = 84; t < n; t++, o += 50) {
    const q = [0, 1, 2].map((k) => { const i = I[t * 3 + k] * 3; return [P[i], -P[i + 2], P[i + 1] - base]; });
    const [a, b, c] = q, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    [nx, ny, nz, ...a, ...b, ...c].forEach((f, i) => v.setFloat32(o + i * 4, f, true));
  }
  return out;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** 3MF core spec, with one base material per colour assigned triangle by triangle. */
export function to3MF(m: MeshData, title: string, hex: string[]): Uint8Array<ArrayBuffer> {
  const { positions: P, indices: I, triColors: C } = m, x: string[] = [], f = (n: number) => +n.toFixed(4);
  x.push('<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">\n',
    `<metadata name="Title">${esc(title)}</metadata><metadata name="Application">Huat Tree</metadata>\n<resources><basematerials id="1">`,
    ...hex.map((h, i) => `<base name="${esc(m.palette[i] ?? `colour ${i + 1}`)}" displaycolor="${h.toUpperCase()}"/>`), `</basematerials>\n<object id="2" type="model" name="${esc(title)}" pid="1" pindex="0"><mesh><vertices>`);
  for (let i = 0; i < P.length; i += 3) x.push(`<vertex x="${f(P[i])}" y="${f(-P[i + 2])}" z="${f(P[i + 1] - m.min[1])}"/>`);
  x.push('</vertices><triangles>');
  for (let t = 0; t < C.length; t++) x.push(`<triangle v1="${I[t * 3]}" v2="${I[t * 3 + 1]}" v3="${I[t * 3 + 2]}" pid="1" p1="${C[t]}"/>`);
  x.push('</triangles></mesh></object></resources><build><item objectid="2"/></build></model>');
  return zipSync({
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
    '3D/3dmodel.model': strToU8(x.join('')),
  }, { level: 6 });
}

export function save(data: Uint8Array<ArrayBuffer> | Blob, name: string, type = 'application/octet-stream') {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** A zip built one file at a time. Holding every model at once would run a phone out of memory. */
export class Box {
  private parts: Uint8Array<ArrayBuffer>[] = [];
  private zip = new Zip((e, part) => { if (e) throw e; this.parts.push(part as Uint8Array<ArrayBuffer>); });
  private last: Promise<void> = Promise.resolve();
  /** Resolves once the file is packed and its data can be let go. */
  add(name: string, data: Uint8Array): Promise<void> {
    return (this.last = this.last.then(async () => {
      const f = new ZipDeflate(name, { level: 5 }), STEP = 1 << 20; this.zip.add(f);
      // In slices, so the page stays responsive.
      for (let i = 0; i === 0 || i < data.length; i += STEP) { f.push(data.subarray(i, i + STEP), i + STEP >= data.length); await new Promise((ok) => setTimeout(ok)); }
    }));
  }
  async close(): Promise<Blob> { await this.last; this.zip.end(); return new Blob(this.parts, { type: 'application/zip' }); }
}

/** Rough figures for 0.2 mm layers, two walls and 15% infill in PLA. */
export function estimate(r: PrintReport) {
  const shell = Math.min(r.volumeMm3, r.areaMm2 * 1.0), plastic = shell + (r.volumeMm3 - shell) * 0.15;
  return { grams: plastic * 0.00124, minutes: 6 + plastic / 7 / 60 + r.size[1] / 0.2 / 22 };
}

export interface Check { ok: boolean; label: string; detail: string }
export function printChecks(r: PrintReport, flatBase = false): { score: number; checks: Check[] } {
  const lean = r.size[1] / Math.sqrt(Math.max(r.baseAreaMm2, 1)), stands = r.baseAreaMm2 > 30 && lean < 9;
  const checks: Check[] = [
    { ok: r.watertight, label: tr('Watertight', '密封性'), detail: r.watertight ? tr('No holes in the surface', '表面没有破洞') : tr(`${r.openEdges} open edges`, `有 ${r.openEdges} 条破边`) },
    { ok: r.solids === 1, label: tr('One piece', '完整度'), detail: r.solids === 1 ? tr('Nothing will fall off', '不会掉零件') : tr(`${r.solids} loose pieces`, `散成 ${r.solids} 块`) },
    { ok: r.thinnestMm >= 0.8, label: tr('Thick enough', '厚度'), detail: tr(`Thinnest part is about ${r.thinnestMm.toFixed(1)} mm`, `最薄处约 ${r.thinnestMm.toFixed(1)} 毫米`) },
    { ok: stands, label: tr('Stands on the bed', '底面'), detail: stands ? tr(`${Math.round(r.baseAreaMm2)} mm² touches down`, `底部接触 ${Math.round(r.baseAreaMm2)} 平方毫米`) : flatBase ? tr('Little touches down, so print with a brim', '接触面积小，打印时加裙边') : tr('Turn on flat base, or print with a brim', '请打开“平底”，或打印时加裙边') },
    { ok: r.overhangPct < 9, label: tr('Overhangs', '悬空'), detail: r.overhangPct < 9 ? tr('Few steep undersides', '几乎没有悬空的地方') : tr(`${Math.round(r.overhangPct)}% is steeper than 45°, so use tree supports`, `${Math.round(r.overhangPct)}% 超过 45°，建议加树状支撑`) },
  ];
  const w = [35, 25, 12, 14, 14];
  return { score: Math.round(checks.reduce((s, c, i) => s + (c.ok ? w[i] : i === 4 ? w[i] * Math.max(0, 1 - (r.overhangPct - 9) / 20) : 0), 0)), checks };
}
