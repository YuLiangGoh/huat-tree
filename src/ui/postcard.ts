/** A 1600 × 2000 picture of the tree with your greeting under it. */
import type { Stage } from '../scene/stage';
import { loadGlyphs } from '../sdf/glyph';
import { tr } from '../i18n';
import { greeting } from './packet';
import { thisYear, type Store } from './store';

function wrap(g: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = []; let line = '';
  // Chinese breaks anywhere; English breaks at spaces.
  for (const bit of text.match(/\p{Script=Han}|[^\s\p{Script=Han}]+|\s+/gu) ?? []) { if (line && g.measureText(line + bit).width > width) { out.push(line.trim()); line = bit.trimStart(); } else line += bit; }
  if (line.trim()) out.push(line.trim());
  return out;
}

export async function postcard(store: Store, stage: Stage): Promise<Blob> {
  const W = 1600, H = 2000, PIC = 1480, { greeting: v } = store.state, y = thisYear(), msg = v.msg || greeting(), to = v.to && tr(`To ${v.to}`, `给 ${v.to}`), from = v.from && tr(`From ${v.from}`, `${v.from} 敬贺`);
  await Promise.all([loadGlyphs(y.zh), loadGlyphs(msg + to + from + y.ganzhi + '年', 'serif'), document.fonts.load('600 40px "Huat Sans"')]);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!, brush = '"Huat Brush", "Ma Shan Zheng", "Huat Serif"', serif = '"Huat Sans", "Archivo Variable", "Huat Serif", "Noto Serif SC"';
  g.fillStyle = '#f7f0e0'; g.fillRect(0, 0, W, H);
  g.drawImage(stage.capture(W - 120, PIC - 60), 60, 60);
  g.fillStyle = '#c8161d'; g.textBaseline = 'alphabetic';
  if (to) { g.font = `700 46px ${serif}`; g.fillText(to, 60, PIC + 92); }
  g.fillStyle = '#211a16'; g.font = `500 50px ${serif}`;
  const top = PIC + (to ? 170 : 110), lines = wrap(g, msg, W - 480).slice(0, 5); lines.forEach((l, i) => g.fillText(l, 60, top + i * 66));
  if (from) { g.fillStyle = '#c8161d'; g.font = `700 46px ${serif}`; g.fillText(from, 60, Math.min(H - 60, top + lines.length * 66 + 26)); }
  // Seal
  g.save(); g.translate(W - 220, PIC + 250); g.rotate(-0.05); g.fillStyle = '#c8161d'; g.beginPath(); g.roundRect(-150, -150, 300, 300, 26); g.fill();
  g.fillStyle = '#f7f0e0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `230px ${brush}`; g.fillText(y.zh, 0, 8); g.restore();
  g.textAlign = 'center'; g.fillStyle = '#0d6b4f'; g.font = `700 32px ${serif}`; g.fillText(`${y.ganzhi}年 ${y.date.y}`, W - 220, PIC + 455);
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error(tr('Could not draw the postcard', '明信片没画成')))), 'image/png'));
}
