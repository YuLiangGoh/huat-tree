import './fonts/core.css';
import './style.css';
import { lights } from './culture/luck';
import { SHEET } from './device';
import { fontsFor } from './fonts';
import { isZh, remember, tr } from './i18n';
import { Stage } from './scene/stage';
import { decode, encode, load, save, starter } from './state';
import { almanac } from './ui/almanac';
import { card } from './ui/card';
import { button, fill, h, icon, toast, zh } from './ui/dom';
import { ornamentsTab } from './ui/ornaments-tab';
import { openPacket } from './ui/packet';
import { sendTab } from './ui/send-tab';
import { bottomSheet } from './ui/sheet';
import { Store, thisYear } from './ui/store';
import { treeTab } from './ui/tree-tab';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const body = document.body, panel = $('panel'), overlay = $('overlay'), canvas = $<HTMLCanvasElement>('view');
document.documentElement.lang = tr('en', 'zh-Hans');
document.title = tr('Huat Tree 發樹: design a New Year tree, print every ornament', '發樹 Huat Tree：设计一棵年树，把挂饰都打印出来');
canvas.setAttribute('aria-label', tr('Your New Year tree in 3D. Arrow keys turn it.', '你的 3D 年树，按左右方向键转动。')); panel.setAttribute('aria-label', tr('Design your tree', '设计你的树'));
const narrow = matchMedia(SHEET), year = thisYear();

// `#t=` is a gift and opens as a red packet. `#e=` is that same tree after you changed it.
const [, how, code] = location.hash.match(/^#([te])=(.+)$/) ?? [], shared = code ? decode(code) : null, own = load();
if (code && !shared) setTimeout(() => toast(tr('That link is damaged or cut short, so here is a tree to start from.', '这个链接损坏了或者不完整，先给你一棵新树。')), 600);
const store = new Store(shared ?? own ?? starter(year.id));
if (shared) store.persist = (s) => history.replaceState(null, '', `#e=${encode(s)}`);

let stage: Stage;
try { stage = new Stage(canvas); } catch (e) {
  fill(overlay, h('p', { class: 'fail' }, tr('This browser could not start WebGL, which draws the tree. Try another browser, or turn on hardware acceleration.', '这个浏览器启动不了 WebGL，画不出树。请换个浏览器，或打开硬件加速。')));
  throw e;
}

// ---------- Panel ----------

const page = h('div', { class: 'page' }), sheet = bottomSheet(panel, page, () => layout());

const head = almanac(store);
const tabs = [
  { id: 'tree', zh: '树', name: tr('Tree', '选树'), view: treeTab(store) },
  { id: 'ornaments', zh: '饰', name: tr('Ornaments', '挂饰'), view: ornamentsTab(store, (id, notes) => { fresh = notes; store.select(id); setTimeout(() => stage.burstAt(id), 700); stage.sound.chime(2); }) },
  { id: 'send', zh: '礼', name: tr('Send', '送礼'), view: sendTab(store, stage, () => packet(store.state)) },
];
let tab = 'ornaments', fresh: string[] = [];
const tabButtons = tabs.map((t) => h('button', { type: 'button', role: 'tab', id: `tab-${t.id}`, 'aria-controls': `pane-${t.id}`, onclick: () => open(t.id) }, !isZh() && zh(t.zh), t.name));
const panes = tabs.map((t) => h('div', { role: 'tabpanel', id: `pane-${t.id}`, 'aria-labelledby': `tab-${t.id}` }, t.view.el));
const bar = h('div', { class: 'tabs', role: 'tablist', 'aria-label': tr('What to change', '要改什么'), onkeydown: (e: Event) => {
  const k = (e as KeyboardEvent).key, d = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0; if (!d) return;
  const n = (tabs.findIndex((t) => t.id === tab) + d + tabs.length) % tabs.length; open(tabs[n].id); tabButtons[n].focus();
} }, tabButtons);
const gift = h('div', { class: 'gift' }), home = h('div', { class: 'home' }, gift, head.el, bar, panes);
function open(id: string) {
  tab = id;
  tabs.forEach((t, i) => { const on = t.id === id; tabButtons[i].setAttribute('aria-selected', String(on)); tabButtons[i].tabIndex = on ? 0 : -1; panes[i].hidden = !on; });
  if (page.scrollTop > bar.offsetTop) page.scrollTop = bar.offsetTop;
}
open(tab); page.append(home); sheet.handle(head.el);

let shown: { id: string; view: ReturnType<typeof card> } | null = null, scroll = 0;
function route() {
  const id = store.find(store.selected) ? store.selected : null;
  if (id === (shown?.id ?? null)) return;
  if (!shown) scroll = page.scrollTop;
  shown?.view.dispose(); shown = null;
  if (id) {
    const view = card(store, stage, id, fresh, () => { store.select(null); }); fresh = [];
    shown = { id, view }; page.replaceChildren(view.el); page.scrollTop = 0; sheet.rest();
    if (document.activeElement !== canvas) view.focus();
  } else { page.replaceChildren(home); page.scrollTop = scroll; }
  stage.select(id); layout();
}

// ---------- Over the stage ----------

const undo = h('button', { type: 'button', class: 'round', 'aria-label': tr('Undo', '撤销'), title: tr('Undo', '撤销'), onclick: () => store.undo() }, icon('undo'));
const night = h('button', { type: 'button', class: 'round', onclick: () => store.set({ night: !store.state.night }) });
const sound = h('button', { type: 'button', class: 'round', onclick: async () => { await stage.sound.toggle(); muted = !stage.sound.on; paintSound(); } });
let muted = false;
const paintSound = () => { const on = stage.sound.on; fill(sound, icon(on ? 'sound' : 'mute')); sound.setAttribute('aria-label', on ? tr('Turn sound off', '关掉声音') : tr('Turn sound on', '打开声音')); sound.title = on ? tr('Sound off', '关声音') : tr('Sound on', '开声音'); };
const huat = h('button', { type: 'button', class: 'huat', title: tr('Firecrackers, a lion, and your couplet in fireworks', '放鞭炮，舞醒狮，烟花打出你的横批'), onclick: () => void party() }, zh('發'), h('b', {}, tr('Huat!', '发啊！')));
const dock = h('div', { class: 'dock' }, undo, h('button', { type: 'button', class: 'round', 'aria-label': tr('Turn the tree left', '向左转'), onclick: () => stage.turn(-0.8) }, icon('left')), huat, h('button', { type: 'button', class: 'round', 'aria-label': tr('Turn the tree right', '向右转'), onclick: () => stage.turn(0.8) }, icon('right')), night, sound);
const hint = h('p', { class: 'hint' }, tr('Drag to turn the tree. Tap an ornament to change it.', '拖动可以转树，点一下挂饰就能修改。'));
const layerText = h('b', {}), layers = h('div', { class: 'layers' }, layerText, button(tr('Skip to the end', '直接看成品'), () => stage.bench.finishNow()));
// Written in the language it leads to. A reload rebuilds every label, so anything unsaved is saved first.
const other = h('button', { type: 'button', class: 'lang', lang: tr('zh-Hans', 'en'), onclick: () => {
  if (shared && store.persist !== save) store.persist(store.state); else store.flush();
  remember(tr('zh', 'en')); location.reload();
} }, tr('中文', 'English'));
overlay.append(hint, dock, layers, other);
if (own || shared) hint.remove();
canvas.addEventListener('pointerdown', () => hint.classList.add('gone'), { once: true });
paintSound();

stage.bench.onLayer = (mm, total, done) => {
  const n = Math.min(Math.ceil(mm / 0.2), Math.round(total / 0.2)), all = Math.round(total / 0.2);
  layerText.textContent = tr(`Layer ${n} of ${all}`, `第 ${n} 层，共 ${all} 层`);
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
  fill(gift, h('p', {}, from ? tr(`A tree from ${from}`, `${from} 送你的树`) : tr('A tree someone sent you', '别人送你的树')), h('div', {},
    button(tr('Read the message', '看贺词'), () => packet(shared), { class: 'chip' }),
    button(tr('Keep this tree', '收下这棵树'), () => {
      const before = own; store.persist = save; save(store.state); history.replaceState(null, '', location.pathname + location.search); paintGift();
      toast(tr('This is your tree now.', '这棵树归你了。'), before ? { label: tr('Get my old tree back', '换回原来的树'), run: () => { save(before); store.replace(before); } } : undefined);
    }, { class: 'chip' }),
    button(own ? tr('Back to my tree', '回到我的树') : tr('Grow my own', '自己种一棵'), () => { store.persist = save; history.replaceState(null, '', location.pathname + location.search); store.replace(own ?? starter(year.id)); stage.regrow(); paintGift(); }, { class: 'chip' })));
}
paintGift();

const packet = (s: { greeting: typeof store.state.greeting }) => openPacket(s.greeting, {
  onOpen: () => { stage.sound.chime(3); stage.shower(); },
  onClose: () => { stage.regrow(); },
});

// ---------- Wiring ----------

function layout() {
  const cinema = body.classList.contains('cinema');
  if (!narrow.matches) { stage.asleep = false; return stage.setInset(cinema ? 0 : innerWidth - panel.offsetLeft, 0); }
  // Pulled right up, the sheet hides the tree: leave the camera where it is and stop drawing.
  const covers = Math.min(sheet.height(), innerHeight * 0.5);
  stage.setInset(0, cinema ? 0 : covers + 34, cinema || sheet.dragging ? 0 : covers - 18); stage.asleep = !cinema && sheet.covering();
}
new ResizeObserver(layout).observe(panel); narrow.addEventListener('change', layout);

function sync() {
  const s = store.state;
  stage.apply(s, lights(s.heightCm, s.density).count);
  body.classList.toggle('night', s.night);
  undo.disabled = !store.canUndo;
  fill(night, icon(s.night ? 'sun' : 'moon')); night.setAttribute('aria-label', s.night ? tr('Switch to day', '切换到白天') : tr('Switch to night', '切换到夜晚')); night.title = s.night ? tr('Day', '白天') : tr('Night', '夜晚');
  fontsFor(JSON.stringify([s.couplet, s.greeting, s.custom.map((r) => [r.name, r.zhName, r.zh, r.zhMeaning])]));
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
// Phones drop a page they need the memory of without warning, and the graphics context even sooner.
document.addEventListener('visibilitychange', () => { if (document.hidden) store.flush(); });
canvas.addEventListener('webglcontextrestored', () => { store.flush(); location.reload(); });

if (import.meta.env.DEV) Object.assign(window, { stage, store });
sync(); layout();
if (shared && how === 't') packet(shared);
