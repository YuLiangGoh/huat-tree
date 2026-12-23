/** The red packet a shared link arrives in. */
import type { Greeting } from '../state';
import { h, icon, zh } from './dom';
import { thisYear } from './store';

export function openPacket(g: Greeting, opts: { onOpen: () => void; onClose: () => void }) {
  const y = thisYear(), from = g.from.trim(), to = g.to.trim();
  const letter = h('div', { class: 'letter' }, to && h('p', { class: 'who' }, `To ${to}`), h('p', { class: 'msg' }, g.msg.trim() || `恭喜发财! Happy Year of the ${y.name}.`), from && h('p', { class: 'who' }, `From ${from}`),
    h('button', { type: 'button', class: 'btn solid', onclick: () => dlg.close() }, 'See your tree'));
  const seal = h('button', { type: 'button', class: 'seal', 'aria-label': 'Open the red packet', onclick: () => {
    if (dlg.classList.contains('open')) return;
    dlg.classList.add('open'); seal.disabled = true; opts.onOpen();
    setTimeout(() => letter.querySelector('button')!.focus({ preventScroll: true }), 900);
  } }, h('span', { lang: 'zh', 'aria-hidden': 'true' }, '开'));
  const dlg = h('dialog', { class: 'packet', 'aria-label': from ? `A red packet from ${from}` : 'A red packet for you' },
    h('div', { class: 'envelope' }, h('div', { class: 'inside' }), letter, h('div', { class: 'front' }, h('p', { class: 'for' }, to ? `For ${to}` : 'For you'), zh(y.zh, 'year'), h('p', { class: 'sender' }, from ? `from ${from}` : 'Someone grew you a tree')), h('div', { class: 'flap' }), seal),
    h('button', { type: 'button', class: 'skip', onclick: () => dlg.close() }, icon('close'), 'Skip'));
  dlg.addEventListener('close', () => { dlg.remove(); opts.onClose(); });
  document.body.append(dlg); dlg.showModal(); seal.focus();
}
