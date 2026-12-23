/** On phones the panel is a sheet at the bottom of the screen: peeking, half way up, or nearly full. */
import { SHEET } from '../device';
import { tr } from '../i18n';
import { h } from './dom';

type Stop = 'low' | 'mid' | 'tall';
const NEXT: Record<Stop, Stop> = { low: 'mid', mid: 'tall', tall: 'low' };

export function bottomSheet(panel: HTMLElement, page: HTMLElement, moved: () => void) {
  const root = document.documentElement, { classList } = document.body, on = matchMedia(SHEET);
  let stop: Stop = 'mid', dragging = false, typing = false;
  const go = (to: Stop) => { stop = to; classList.toggle('low', to === 'low'); classList.toggle('tall', to === 'tall'); root.style.removeProperty('--sheet'); grip.setAttribute('aria-expanded', String(to !== 'low')); moved(); };
  const grip = h('button', { type: 'button', class: 'grip', 'aria-label': tr('Panel size', '面板大小'), onclick: () => go(NEXT[stop]) });
  // Always at the height the sheet is heading for, while the sheet itself is still sliding there.
  const probe = h('div', { class: 'probe', 'aria-hidden': 'true' });
  panel.append(grip, page); document.body.append(probe);

  /** Lets the sheet be pulled by this element, while buttons on it still work. */
  const handle = (el: HTMLElement) => {
    let y0 = 0, h0 = 0, id = -1, y = 0, at = 0, speed = 0;
    el.addEventListener('pointerdown', (e) => { if (!on.matches || typing || id >= 0) return; id = e.pointerId; y0 = y = e.clientY; h0 = panel.offsetHeight; at = e.timeStamp; speed = 0; });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      if (!dragging) { if (Math.abs(e.clientY - y0) < 7) return; dragging = true; el.setPointerCapture(id); classList.add('dragging'); moved(); }
      const dt = Math.max(1, e.timeStamp - at); speed = speed * 0.6 + ((y - e.clientY) / dt) * 0.4; y = e.clientY; at = e.timeStamp;
      root.style.setProperty('--sheet', `${Math.round(Math.max(90, Math.min(innerHeight - 40, h0 + y0 - y)))}px`);
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return; id = -1; if (!dragging) return;
      dragging = false; classList.remove('dragging');
      // Where a flick would carry it, then the nearest stop.
      const flick = e.timeStamp - at < 80 ? Math.max(-0.17, Math.min(0.17, (speed * 160) / innerHeight)) : 0, reach = (h0 + y0 - y) / innerHeight + flick;
      go(reach < 0.33 ? 'low' : reach < 0.68 ? 'mid' : 'tall');
      // The tap that ends a pull is not a press.
      const eat = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; el.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', eat, { capture: true }), 50);
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  };
  handle(grip);

  // The on-screen keyboard covers the bottom of the page without resizing it.
  const vv = window.visualViewport;
  const fit = () => {
    const keys = vv && on.matches ? Math.max(0, root.clientHeight - vv.height * vv.scale - vv.offsetTop) : 0, was = typing;
    typing = keys > 120 && vv!.scale < 1.05; classList.toggle('typing', typing); root.style.setProperty('--keys', typing ? `${Math.round(keys)}px` : '0px'); root.style.setProperty('--seen', typing ? `${Math.round(vv!.height)}px` : '100dvh');
    if (typing !== was) { moved(); if (typing) document.activeElement?.scrollIntoView({ block: 'center' }); }
  };
  vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit);

  return {
    handle,
    /** Half way: enough of the tree and enough of the panel. */
    rest: () => { if (stop !== 'mid') go('mid'); },
    height: () => probe.offsetHeight,
    get dragging() { return dragging; },
    covering: () => typing || (stop === 'tall' && !dragging),
  };
}
