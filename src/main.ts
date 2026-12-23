import './fonts.css';
import './style.css';
import { lights } from './culture/luck';
import { Stage } from './scene/stage';
import { decode, encode, load, save, starter } from './state';
import { almanac } from './ui/almanac';
import { card } from './ui/card';
import { button, fill, h, icon, toast, zh } from './ui/dom';
import { ornamentsTab } from './ui/ornaments-tab';
import { openPacket } from './ui/packet';
import { sendTab } from './ui/send-tab';
import { Store, thisYear } from './ui/store';
import { treeTab } from './ui/tree-tab';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const body = document.body, panel = $('panel'), overlay = $('overlay'), canvas = $<HTMLCanvasElement>('view');
const narrow = matchMedia('(max-width: 860px)'), year = thisYear();

// `#t=` is a gift and opens as a red packet. `#e=` is that same tree after you changed it.
const [, how, code] = location.hash.match(/^#([te])=(.+)$/) ?? [], shared = code ? decode(code) : null, own = load();
if (code && !shared) setTimeout(() => toast('That link is damaged or cut short, so here is a tree to start from.'), 600);
const store = new Store(shared ?? own ?? starter(year.id));
if (shared) store.persist = (s) => history.replaceState(null, '', `#e=${encode(s)}`);

let stage: Stage;
try { stage = new Stage(canvas); } catch (e) {
  fill(overlay, h('p', { class: 'fail' }, 'This browser could not start WebGL, which draws the tree. Try another browser, or turn on hardware acceleration.'));
  throw e;
}

// ---------- Panel ----------

const page = h('div', { class: 'page' }), sheet = h('button', { type: 'button', class: 'sheet', 'aria-label': 'Show more or less of the panel', onclick: () => { body.classList.toggle('low'); layout(); } });
panel.append(sheet, page);

const head = almanac(store);
const tabs = [
  { id: 'tree', zh: '树', name: 'Tree', view: treeTab(store) },
  { id: 'ornaments', zh: '饰', name: 'Ornaments', view: ornamentsTab(store, (id, notes) => { fresh = notes; store.select(id); setTimeout(() => stage.burstAt(id), 700); stage.sound.chime(2); }) },
  { id: 'send', zh: '礼', name: 'Send', view: sendTab(store, stage, () => packet(store.state)) },
];
let tab = 'ornaments', fresh: string[] = [];
const tabButtons = tabs.map((t) => h('button', { type: 'button', role: 'tab', id: `tab-${t.id}`, 'aria-controls': `pane-${t.id}`, onclick: () => open(t.id) }, zh(t.zh), t.name));
const panes = tabs.map((t) => h('div', { role: 'tabpanel', id: `pane-${t.id}`, 'aria-labelledby': `tab-${t.id}` }, t.view.el));
const bar = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'What to change', onkeydown: (e: Event) => {
  const k = (e as KeyboardEvent).key, d = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0; if (!d) return;
  const n = (tabs.findIndex((t) => t.id === tab) + d + tabs.length) % tabs.length; open(tabs[n].id); tabButtons[n].focus();
} }, tabButtons);
const gift = h('div', { class: 'gift' }), home = h('div', { class: 'home' }, gift, head.el, bar, panes);
function open(id: string) {
  tab = id;
  tabs.forEach((t, i) => { const on = t.id === id; tabButtons[i].setAttribute('aria-selected', String(on)); tabButtons[i].tabIndex = on ? 0 : -1; panes[i].hidden = !on; });
  if (page.scrollTop > bar.offsetTop) page.scrollTop = bar.offsetTop;
}
open(tab); page.append(home);

let shown: { id: string; view: ReturnType<typeof card> } | null = null, scroll = 0;
function route() {
  const id = store.find(store.selected) ? store.selected : null;
  if (id === (shown?.id ?? null)) return;
  if (!shown) scroll = page.scrollTop;
  shown?.view.dispose(); shown = null;
  if (id) {
    const view = card(store, stage, id, fresh, () => { store.select(null); }); fresh = [];
    shown = { id, view }; page.replaceChildren(view.el); page.scrollTop = 0; body.classList.remove('low');
    if (document.activeElement !== canvas) view.focus();
  } else { page.replaceChildren(home); page.scrollTop = scroll; }
  stage.select(id); layout();
}

// ---------- Over the stage ----------

const undo = h('button', { type: 'button', class: 'round', 'aria-label': 'Undo', title: 'Undo', onclick: () => store.undo() }, icon('undo'));
const night = h('button', { type: 'button', class: 'round', onclick: () => store.set({ night: !store.state.night }) });
const sound = h('button', { type: 'button', class: 'round', onclick: async () => { await stage.sound.toggle(); muted = !stage.sound.on; paintSound(); } });
let muted = false;
const paintSound = () => { const on = stage.sound.on; fill(sound, icon(on ? 'sound' : 'mute')); sound.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); sound.title = on ? 'Sound off' : 'Sound on'; };
const huat = h('button', { type: 'button', class: 'huat', title: 'Firecrackers, a lion, and your couplet in fireworks', onclick: () => void party() }, zh('發'), h('b', {}, 'Huat!'));
const dock = h('div', { class: 'dock' }, undo, h('button', { type: 'button', class: 'round', 'aria-label': 'Turn the tree left', onclick: () => stage.turn(-0.8) }, icon('left')), huat, h('button', { type: 'button', class: 'round', 'aria-label': 'Turn the tree right', onclick: () => stage.turn(0.8) }, icon('right')), night, sound);
const hint = h('p', { class: 'hint' }, 'Drag to turn the tree. Tap an ornament to change it.');
const layerText = h('b', {}), layers = h('div', { class: 'layers' }, layerText, button('Skip to the end', () => stage.bench.finishNow()));
overlay.append(hint, dock, layers);
if (own || shared) hint.remove();
canvas.addEventListener('pointerdown', () => hint.classList.add('gone'), { once: true });
paintSound();

stage.bench.onLayer = (mm, total, done) => {
  layerText.textContent = `Layer ${Math.min(Math.ceil(mm / 0.2), Math.round(total / 0.2))} of ${Math.round(total / 0.2)}`;
  if (done) { body.classList.remove('printing'); stage.sound.chime(4); }
};

async function party() {
  if (stage.celebrating) return;
  store.select(null);
  if (!muted && !stage.sound.on) { await stage.sound.toggle(true); paintSound(); }
  body.classList.add('cinema'); layout(); huat.disabled = true;
  await stage.celebrate(store.state.couplet[2].trim() || '恭喜发财');
  huat.disabled = false; curtain();
}
function curtain() { if (body.classList.contains('cinema')) { body.classList.remove('cinema'); layout(); } }

function paintGift() {
  if (!shared || store.persist === save) { gift.remove(); return; }
  const from = shared.greeting.from.trim();
  fill(gift, h('p', {}, from ? `A tree from ${from}` : 'A tree someone sent you'), h('div', {},
    button('Read the message', () => packet(shared), { class: 'chip' }),
    button('Keep this tree', () => {
      const before = own; store.persist = save; save(store.state); history.replaceState(null, '', location.pathname + location.search); paintGift();
      toast('This is your tree now.', before ? { label: 'Get my old tree back', run: () => { save(before); store.replace(before); } } : undefined);
    }, { class: 'chip' }),
    button(own ? 'Back to my tree' : 'Grow my own', () => { store.persist = save; history.replaceState(null, '', location.pathname + location.search); store.replace(own ?? starter(year.id)); stage.regrow(); paintGift(); }, { class: 'chip' })));
}
paintGift();

const packet = (s: { greeting: typeof store.state.greeting }) => openPacket(s.greeting, {
  onOpen: () => { stage.sound.chime(3); stage.shower(); },
  onClose: () => { stage.regrow(); },
});

// ---------- Wiring ----------

function layout() {
  const cinema = body.classList.contains('cinema');
  if (narrow.matches) stage.setInset(0, cinema ? 0 : panel.offsetHeight + 34); else stage.setInset(cinema ? 0 : panel.offsetWidth + 18, 0);
}
new ResizeObserver(layout).observe(panel); narrow.addEventListener('change', layout);

function sync() {
  const s = store.state;
  stage.apply(s, lights(s.heightCm, s.density).count);
  body.classList.toggle('night', s.night);
  undo.disabled = !store.canUndo;
  fill(night, icon(s.night ? 'sun' : 'moon')); night.setAttribute('aria-label', s.night ? 'Switch to day' : 'Switch to night'); night.title = s.night ? 'Day' : 'Night';
  route(); head.sync(); for (const t of tabs) t.view.sync(); shown?.view.sync();
}
store.on(sync);
stage.onSelect = (id) => { if (body.classList.contains('cinema')) return curtain(); store.select(id); };
stage.onMove = (id, t, a) => store.edit(id, { t, a });
stage.onNight = (n) => { if (store.state.night !== n) store.set({ night: n }); };

addEventListener('keydown', (e) => {
  const typing = (e.target as HTMLElement).closest?.('input:not([type=range],[type=radio],[type=checkbox]), textarea, select');
  if (e.key === 'Escape' && !document.querySelector('dialog[open]')) { if (body.classList.contains('cinema')) curtain(); else if (stage.inspecting) { stage.inspecting = false; store.select(null); } else store.select(null); }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !typing) { e.preventDefault(); store.undo(); }
  if (e.target === canvas && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); stage.turn(e.key === 'ArrowLeft' ? -0.4 : 0.4); }
});
addEventListener('hashchange', () => location.reload());

if (import.meta.env.DEV) Object.assign(window, { stage, store });
sync(); layout();
if (shared && how === 't') packet(shared);
