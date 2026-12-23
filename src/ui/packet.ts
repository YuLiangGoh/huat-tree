/** The red packet a shared link arrives in. */
import type { Greeting } from '../state';
import { tr } from '../i18n';
import { h, icon, zh } from './dom';
import { thisYear } from './store';

/** What the letter says when you wrote nothing. */
export const greeting = () => { const y = thisYear(); return tr(`恭喜发财! Happy Year of the ${y.name}.`, `恭喜发财，${y.zh}年大吉！`); };

export function openPacket(g: Greeting, opts: { onOpen: () => void; onClose: () => void }) {
  const y = thisYear(), from = g.from.trim(), to = g.to.trim();
  const letter = h('div', { class: 'letter' }, to && h('p', { class: 'who' }, tr(`To ${to}`, `给 ${to}`)), h('p', { class: 'msg' }, g.msg.trim() || greeting()), from && h('p', { class: 'who' }, tr(`From ${from}`, `${from} 敬贺`)),
    h('button', { type: 'button', class: 'btn solid', onclick: () => dlg.close() }, tr('See your tree', '看看你的树')));
  const seal = h('button', { type: 'button', class: 'seal', 'aria-label': tr('Open the red packet', '拆红包'), onclick: () => {
    if (dlg.classList.contains('open')) return;
    dlg.classList.add('open'); seal.disabled = true; opts.onOpen();
    setTimeout(() => letter.querySelector('button')!.focus({ preventScroll: true }), 900);
  } }, h('span', { lang: 'zh', 'aria-hidden': 'true' }, '开'));
  const dlg = h('dialog', { class: 'packet', 'aria-label': from ? tr(`A red packet from ${from}`, `${from} 送来的红包`) : tr('A red packet for you', '给你的红包') },
    h('div', { class: 'envelope' }, h('div', { class: 'inside' }), letter, h('div', { class: 'front' }, h('p', { class: 'for' }, to ? tr(`For ${to}`, `给 ${to}`) : tr('For you', '给你')), zh(y.zh, 'year'), h('p', { class: 'sender' }, from ? tr(`from ${from}`, `${from} 敬贺`) : tr('Someone grew you a tree', '有人为你种了一棵树'))), h('div', { class: 'flap' }), seal),
    h('button', { type: 'button', class: 'skip', onclick: () => dlg.close() }, icon('close'), tr('Skip', '跳过')));
  dlg.addEventListener('close', () => { dlg.remove(); opts.onClose(); });
  document.body.append(dlg); dlg.showModal(); seal.focus();
}
