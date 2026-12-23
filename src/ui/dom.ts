/** Small DOM helpers. Text always goes in as text, never as HTML. */
export type Child = Node | string | number | false | null | undefined | Child[];
type Props = Record<string, unknown>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'vars') for (const [n, x] of Object.entries(v as Record<string, string>)) el.style.setProperty(n, x);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k.includes('-') || k === 'role' || k === 'for' || k === 'list') el.setAttribute(k, String(v));
    else if (k in el) (el as unknown as Props)[k] = v;
    else el.setAttribute(k, String(v));
  }
  add(el, kids);
  return el;
}
function add(el: Node, kids: Child[]) {
  for (const k of kids) {
    if (Array.isArray(k)) add(el, k);
    else if (k !== false && k !== null && k !== undefined) el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}
export const fill = (el: Element, ...kids: Child[]) => { el.replaceChildren(); add(el, kids); };
/** Chinese text, marked so that screen readers switch voice. */
export const zh = (text: string, cls = '') => h('span', { lang: 'zh', class: cls }, text);

const PATHS = {
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', left: 'm15 5-7 7 7 7', right: 'm9 5 7 7-7 7', up: 'm5 15 7-7 7 7', down: 'm5 9 7 7 7-7', close: 'M6 6l12 12M18 6 6 18',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19',
  sound: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', mute: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM16 9.5l5 5M21 9.5l-5 5',
  save: 'M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14', copy: 'M9 9h10v11H9zM5 15V4h10', bin: 'M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13', look: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 21 21', print: 'M5 20h14M7 16.5h10M8.5 13h7M12 3v3.5M9.5 6.5h5L12 10Z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1', image: 'M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17M15.5 9.5h.01', mail: 'M4 6h16v12H4zM4 7l8 6 8-6', tick: 'm5 12.5 4.5 4.5L19 7',
} as const;
export function icon(name: keyof typeof PATHS): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icon'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PATHS[name]); s.append(p);
  return s;
}

let toastTimer = 0;
export function toast(text: string, action?: { label: string; run: () => void }) {
  const box = document.getElementById('toast')!;
  fill(box, h('span', {}, text), action && h('button', { type: 'button', onclick: () => { box.classList.remove('on'); action.run(); } }, action.label));
  box.classList.add('on');
  clearTimeout(toastTimer); toastTimer = window.setTimeout(() => box.classList.remove('on'), action ? 7000 : 4200);
}

export const button = (label: Child, run: (e: Event) => void, props: Props = {}) => h('button', { type: 'button', onclick: run, ...props }, label);

/** One choice out of a few, as real radio buttons. */
export function choice<T extends string>(name: string, legend: string, items: { id: T; label: Child; title?: string }[], get: () => T, set: (v: T) => void, cls = 'seg') {
  const inputs = items.map((i) => h('input', { type: 'radio', name, value: i.id, onchange: () => set(i.id) }));
  const el = h('fieldset', { class: cls }, h('legend', {}, legend), h('div', { class: 'opts' }, items.map((i, n) => h('label', { title: i.title }, inputs[n], h('span', { class: 'opt' }, i.label)))));
  const sync = () => inputs.forEach((x) => { x.checked = x.value === get(); });
  sync();
  return { el, sync };
}

export function slider(label: string, o: { min: number; max: number; step: number; get: () => number; set: (v: number) => void; show: (v: number) => string }) {
  const out = h('output', {}), input = h('input', { type: 'range', min: String(o.min), max: String(o.max), step: String(o.step), 'aria-label': label });
  const paint = () => { const v = o.get(); if (+input.value !== v) input.value = String(v); out.textContent = o.show(v); input.setAttribute('aria-valuetext', o.show(v)); input.style.setProperty('--at', `${((v - o.min) / (o.max - o.min)) * 100}%`); };
  input.addEventListener('input', () => { o.set(+input.value); paint(); });
  paint();
  return { el: h('div', { class: 'slider' }, h('div', { class: 'row' }, h('span', {}, label), out), input), sync: paint };
}

export function toggle(label: string, note: string, get: () => boolean, set: (v: boolean) => void) {
  const input = h('input', { type: 'checkbox', role: 'switch', onchange: () => set(input.checked) });
  const sync = () => { input.checked = get(); };
  sync();
  return { el: h('label', { class: 'toggle' }, input, h('span', { class: 'track' }), h('span', {}, h('b', {}, label), h('small', {}, note))), sync };
}
