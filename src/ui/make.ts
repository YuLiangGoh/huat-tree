/** Turns a wish into an ornament: built-in maker, Claude with your key, or any other AI by copy and paste. */
import { BRIEF, extractJson } from '../prompt/brief';
import { parsePrompt } from '../prompt/parse';
import { isZh, tr } from '../i18n';
import { LIBRARY, plaque } from '../recipes';
import { validateRecipe } from '../sdf/validate';
import type { Recipe } from '../sdf/types';
import type { FinishId } from '../scene/materials';
import { button, choice, fill, h, toast } from './dom';
import type { Store } from './store';

const IDEAS = () => tr(
  ['a jade rabbit on a cloud', 'chubby dragon holding a gold ingot', 'pig riding a koi', 'the Tan family name', '一只抱着元宝的老虎', 'blue and white teapot', 'tall twisted lantern that says 發'],
  ['云上的玉兔', '胖胖的龙抱着金元宝', '骑着锦鲤的小猪', '姓陈', '青花瓷茶壶', '写着“旺”的高灯笼', '财神爷拿着红包']);
const KEY = 'huat-tree/key';
type Engine = 'local' | 'claude' | 'paste';

export function maker(store: Store, made: (id: string, notes: string[]) => void) {
  let engine: Engine = 'local', busy: AbortController | null = null, key = '';
  try { key = localStorage.getItem(KEY) ?? ''; } catch { /* private window */ }

  const wish = h('input', { type: 'text', id: 'wish', placeholder: IDEAS()[0], maxLength: 300, autocomplete: 'off', enterKeyHint: 'go' });
  const go = h('button', { type: 'submit', class: 'btn solid' }, tr('Make it', '做一个')), status = h('div', { class: 'status', role: 'status' });
  const hangIt = (r: Recipe, finish: FinishId, notes: string[]) => { const mine = store.adopt(r), hung = store.add(mine.id, { finish }); fill(status); made(hung.id, notes); };
  const say = (text: string, ...more: Node[]) => fill(status, h('p', {}, text), more.length > 0 && h('div', { class: 'chips' }, more));

  const run = async () => {
    const text = wish.value.trim();
    if (engine === 'local') {
      const r = parsePrompt(text);
      if ('error' in r) return say(r.error, ...(r.letters ? [button(tr(`Cut “${r.letters}” as lettering`, `把“${r.letters}”刻成字牌`), () => hangIt(plaque(r.letters!), 'lacquer', [tr(`Cut “${r.letters}” from brush calligraphy`, `用毛笔字刻了“${r.letters}”`)]), { class: 'chip' })] : []), ...(text ? [button(tr('Ask Claude instead', '请 Claude 来做'), () => { engine = 'claude'; pick.sync(); show(); }, { class: 'chip' })] : []));
      return hangIt(r.recipe, r.finish, r.notes);
    }
    if (!text) return say(tr('Describe an ornament first.', '先描述一个挂饰。'));
    if (busy) { busy.abort(); return; }
    key = keyBox.value.trim();
    if (!key) { keyBox.focus(); return say(tr('Paste your Claude API key first.', '请先贴上你的 Claude API 密钥。')); }
    try { if (keep.checked) localStorage.setItem(KEY, key); else localStorage.removeItem(KEY); } catch { /* private window */ }
    busy = new AbortController(); go.textContent = tr('Stop', '停止'); say(tr('Claude is thinking about the shape…', 'Claude 正在构思造型…'));
    const api = await import('../prompt/claude');
    try {
      const r = await api.askClaude(key, text, (n) => say(tr(`Claude is building it: ${n.toLocaleString('en')} characters so far`, `Claude 正在搭造型，已写了 ${n.toLocaleString('en')} 个字符`)), busy.signal);
      hangIt(r, 'lacquer', [tr('Designed by Claude', '由 Claude 设计')]);
    } catch (e) { say(api.explain(e)); } finally { busy = null; go.textContent = tr('Make it', '做一个'); }
  };

  const keyBox = h('input', { type: 'password', value: key, autocomplete: 'off', spellcheck: false, placeholder: 'sk-ant-…' }), keep = h('input', { type: 'checkbox', checked: !!key, onchange: () => { if (!keep.checked) try { localStorage.removeItem(KEY); } catch { /* private window */ } } });
  const reply = h('textarea', { rows: 3, placeholder: '{ "name": …, "parts": [ … ] }', spellcheck: false });
  const panes: Record<Engine, HTMLElement> = {
    local: h('p', { class: 'note' }, tr(`Runs in your browser, no account. It knows ${LIBRARY.length} things, plus surnames, colours, finishes and shapes, in English and Chinese.`, `直接在浏览器里做，不用注册。会做 ${LIBRARY.length} 种东西，也懂姓氏、颜色、材质和形状，中英文都行。`)),
    claude: h('div', { class: 'stack tight' }, h('label', { class: 'field' }, h('span', {}, tr('Claude API key', 'Claude API 密钥')), keyBox), h('label', { class: 'check' }, keep, tr(' Remember it in this browser', ' 在这个浏览器里记住')),
      h('p', { class: 'note' }, tr('For anything the built-in maker can’t picture. Your key and prompt go straight to Anthropic and nowhere else. Each ornament is billed to your account. Uses Claude Opus 5.6.', '内置工坊做不来的，交给它。密钥和描述只会直接发给 Anthropic，不经过别处。每做一个，费用都算在你的账号上。使用 Claude Opus 5.6。'))),
    paste: h('div', { class: 'stack tight' }, h('p', { class: 'note' }, tr('Use whichever AI you already have. Copy the brief, paste it there, then bring the answer back.', '用你手边的任何 AI 都行：复制说明，贴给它，再把答案贴回来。说明是英文的，AI 看得懂。')),
      button(tr('Copy the brief', '复制说明'), async () => { try { await navigator.clipboard.writeText(`${BRIEF}\n\nDesign this ornament: ${wish.value.trim() || wish.placeholder}`); toast(tr('Copied. Paste it into any AI chat.', '复制好了，贴到任何 AI 对话里就行。')); } catch { say(tr('Your browser blocked copying. Allow clipboard access and try again.', '浏览器不让复制。请允许访问剪贴板，再试一次。')); } }, { class: 'btn' }),
      h('label', { class: 'field' }, h('span', {}, tr('Its answer', 'AI 的答案')), reply),
      button(tr('Hang it', '挂上去'), () => { try { const v = validateRecipe(extractJson(reply.value)); if (!v.recipe) return say(tr(`That recipe needs fixing: ${v.errors.slice(0, 2).join('. ')}.`, `这份配方要改一改：${v.errors.slice(0, 2).join('；')}。`)); reply.value = ''; hangIt(v.recipe, 'lacquer', [tr('Built from your recipe', '按你的配方做成')]); } catch (e) { say((e as Error).message); } }, { class: 'btn solid' })),
  };
  const pick = choice<Engine>('engine', tr('Made by', '谁来做'), [{ id: 'local', label: tr('Built in', '内置工坊') }, { id: 'claude', label: 'Claude' }, { id: 'paste', label: tr('Any AI', '其他 AI') }], () => engine, (v) => { engine = v; show(); });
  const show = () => { for (const [k, p] of Object.entries(panes)) p.hidden = k !== engine; go.hidden = engine === 'paste'; fill(status); };
  show();

  const el = h('section', { class: 'maker' },
    h('form', { onsubmit: (e: Event) => { e.preventDefault(); void run(); } }, h('label', { for: 'wish' }, tr('Describe an ornament', '想要什么挂饰？')), h('div', { class: 'ask' }, wish, go)),
    h('div', { class: 'chips ideas' }, IDEAS().map((t) => button(t, () => { wish.value = t; if (engine === 'paste') return; if (engine === 'local') void run(); else wish.focus(); }, { class: 'chip', lang: !isZh() && /\p{Script=Han}{3}/u.test(t) ? 'zh' : undefined }))),
    status, pick.el, ...Object.values(panes));
  return { el };
}
