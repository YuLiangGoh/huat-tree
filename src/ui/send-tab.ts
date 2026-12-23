/** 礼 Giving the tree away: a link, a postcard, or a box of files to print. */
import { strToU8 } from 'fflate';
import { touch } from '../device';
import { Box, estimate, printChecks, save, toSTL } from '../export/files';
import type { Stage } from '../scene/stage';
import { encode, type Greeting } from '../state';
import { printMesh, slug } from './card';
import { fill, h, icon, toast, zh } from './dom';
import { isZh, tr } from '../i18n';
import { greeting } from './packet';
import { postcard } from './postcard';
import type { Store } from './store';

export const linkFor = (store: Store) => `${location.origin}${location.pathname}#t=${encode(store.state)}`;

export function sendTab(store: Store, stage: Stage, preview: () => void) {
  const g = () => store.state.greeting;
  const field = (k: keyof Greeting, label: string, max: number, placeholder: string) => {
    const el = k === 'msg' ? h('textarea', { rows: 3, maxLength: max, placeholder }) : h('input', { type: 'text', maxLength: max, placeholder, autocomplete: 'off' });
    el.addEventListener('input', () => store.commit({ greeting: { ...g(), [k]: el.value } }, k));
    return { k, el, row: h('label', { class: 'field' }, h('span', {}, label), el) };
  };
  const fields = [field('to', tr('To', '送给'), 40, tr('Ah Ma', '阿嬷')), field('from', tr('From', '落款'), 40, tr('Your name', '你的名字')), field('msg', tr('Message', '贺词'), 240, greeting())];

  const sheet = touch && !!navigator.share;
  const copy = h('button', { type: 'button', class: 'btn solid', onclick: async () => {
    const url = linkFor(store);
    if (sheet) { try { await navigator.share({ title: tr('A New Year tree for you', '送你一棵年树'), url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast(tr('Link copied. It opens as a red packet.', '链接复制好了，对方打开就是一个红包。')); } catch { fill(fallback, h('label', { class: 'field' }, h('span', {}, tr('Copy this link', '复制这个链接')), h('input', { type: 'text', readOnly: true, value: url, onfocus: (e: Event) => (e.target as HTMLInputElement).select() }))); }
  } }, icon('link'), sheet ? tr('Share the link', '分享链接') : tr('Copy the link', '复制链接')), fallback = h('div', {});
  const pic = h('button', { type: 'button', class: 'btn', onclick: async () => { pic.disabled = true; try {
    const png = await postcard(store, stage), file = new File([png], 'huat-tree.png', { type: 'image/png' });
    // On a phone the share sheet is the way to Photos and to chats.
    if (touch && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    save(png, 'huat-tree.png'); toast(tr('Postcard saved.', '明信片保存好了。')); } finally { pic.disabled = false; } } }, icon('image'), tr('Save a postcard', '存成明信片'));

  const progress = h('p', { class: 'note', role: 'status' }), facts = h('p', { class: 'note' });
  const box = h('button', { type: 'button', class: 'btn solid', onclick: async () => {
    const { hung } = store.state; if (!hung.length) return void (progress.textContent = tr('Hang something first.', '先在树上挂点东西吧。'));
    box.disabled = true;
    try {
      // Identical ornaments share one file; the list says how many of each to print.
      const kinds = new Map<string, typeof hung>(); for (const x of hung) { const k = [x.recipe, x.mm, x.flatBase, x.hollow].join(); kinds.set(k, [...(kinds.get(k) ?? []), x]); }
      const zip = new Box(), names = new Set<string>(), lines: string[] = [], todo = [...kinds.values()]; let grams = 0, minutes = 0, i = 0;
      const next = async (): Promise<void> => {
        const same = todo.shift(); if (!same) return;
        const x = same[0], r = store.get(x.recipe); if (!r) return next();
        const m = await printMesh(r, x, true); i++; progress.textContent = tr(`Built ${i} of ${kinds.size}…`, `做好了 ${i} / ${kinds.size}…`);
        const e = estimate(m.report!), c = printChecks(m.report!, x.flatBase); let name = `${slug(r)}-${x.mm}mm${x.hollow ? tr('-hollow', '-空心') : ''}`; while (names.has(name)) name += '-b'; names.add(name);
        grams += e.grams * same.length; minutes += e.minutes * same.length;
        lines.push(tr(`${same.length} x ${name}.stl   ready ${c.score}/100   ${Math.round(e.grams)} g each`, `${same.length} 个 ${name}.stl   打印指数 ${c.score}/100   每个 ${Math.round(e.grams)} 克`) + c.checks.filter((q) => !q.ok).map((q) => `\n      ${q.label}${tr(': ', '：')}${q.detail}`).join(''));
        await zip.add(`${name}.stl`, toSTL(m, r.name));
        return next();
      };
      // A few at a time keeps memory in check.
      await Promise.all(Array.from({ length: touch ? 2 : 4 }, next));
      const G = Math.round(grams), H = Math.round(minutes / 60);
      await zip.add(tr('PRINT-LIST.txt', '打印清单.txt'), strToU8(tr(`Huat Tree print list\n${hung.length} ornaments, about ${G} g of filament and ${H} hours in total.\nEstimates assume PLA, 0.2 mm layers, 2 walls, 15% infill. Your slicer knows better.`, `發樹打印清单\n共 ${hung.length} 件挂饰，大约 ${G} 克耗材，打印 ${H} 小时。\n按 PLA、0.2 毫米层高、2 层外墙、15% 填充估算，以切片软件为准。`) + `\n\n${lines.join('\n')}\n`));
      save(await zip.close(), 'huat-tree-ornaments.zip'); progress.textContent = tr(`Saved ${kinds.size} models for ${hung.length} ornaments, about ${G} g and ${H} hours of printing.`, `已保存 ${kinds.size} 个模型，对应 ${hung.length} 件挂饰，大约 ${G} 克、${H} 小时。`);
    } catch (e) { progress.textContent = tr(`Could not finish the box: ${(e as Error).message}`, `没能打包完：${(e as Error).message}`); } finally { box.disabled = false; }
  } }, icon('save'), tr('Download every ornament', '下载全部挂饰'));

  const el = h('div', { class: 'stack' },
    h('section', { class: 'block' }, h('h3', {}, tr('Send it as a red packet ', '包成红包送出去'), !isZh() && zh('红包')), h('div', { class: 'pair' }, fields[0].row, fields[1].row), fields[2].row, copy, fallback,
      h('p', { class: 'note' }, tr('The whole tree and your message are packed into the link itself. Nothing is uploaded, and anyone with the link can read it.', '整棵树和贺词都装在链接里，不会上传到任何地方。拿到链接的人都能看到内容。')),
      h('div', { class: 'pair' }, h('button', { type: 'button', class: 'btn', onclick: preview }, icon('mail'), tr('See how it opens', '先拆开看看')), pic)),
    h('section', { class: 'block' }, h('h3', {}, tr('Print the whole tree', '整棵树都打印出来')), facts, box, progress));
  const sync = () => {
    for (const f of fields) if (document.activeElement !== f.el && f.el.value !== g()[f.k]) f.el.value = g()[f.k];
    const kinds = new Set(store.state.hung.map((x) => x.recipe)).size; facts.textContent = tr(`One zip with an STL for each of the ${kinds} designs on the tree, at the sizes you set, and a list of how many to print.`, `一个压缩包，树上 ${kinds} 款挂饰各一个 STL，尺寸照你设的，另附一张要打印几个的清单。`);
  };
  sync();
  return { el, sync };
}
