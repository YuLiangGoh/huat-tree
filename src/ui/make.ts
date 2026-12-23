/** Turns a wish into an ornament: built-in maker, Claude with your key, or any other AI by copy and paste. */
import { BRIEF, extractJson } from '../prompt/brief';
import { parsePrompt } from '../prompt/parse';
import { LIBRARY, plaque } from '../recipes';
import { validateRecipe } from '../sdf/validate';
import type { Recipe } from '../sdf/types';
import type { FinishId } from '../scene/materials';
import { button, choice, fill, h, toast } from './dom';
import type { Store } from './store';

const IDEAS = ['a jade rabbit on a cloud', 'chubby dragon holding a gold ingot', 'pig riding a koi', 'the Tan family name', '一只抱着元宝的老虎', 'blue and white teapot', 'tall twisted lantern that says 發'];
const KEY = 'huat-tree/key';
type Engine = 'local' | 'claude' | 'paste';

export function maker(store: Store, made: (id: string, notes: string[]) => void) {
  let engine: Engine = 'local', busy: AbortController | null = null, key = '';
  try { key = localStorage.getItem(KEY) ?? ''; } catch { /* private window */ }

  const wish = h('input', { type: 'text', id: 'wish', placeholder: 'a jade rabbit on a cloud', maxLength: 300, autocomplete: 'off', enterKeyHint: 'go' });
  const go = h('button', { type: 'submit', class: 'btn solid' }, 'Make it'), status = h('div', { class: 'status', role: 'status' });
  const hangIt = (r: Recipe, finish: FinishId, notes: string[]) => { const mine = store.adopt(r), hung = store.add(mine.id, { finish }); fill(status); made(hung.id, notes); };
  const say = (text: string, ...more: Node[]) => fill(status, h('p', {}, text), more.length > 0 && h('div', { class: 'chips' }, more));

  const run = async () => {
    const text = wish.value.trim();
    if (engine === 'local') {
      const r = parsePrompt(text);
      if ('error' in r) return say(r.error, ...(text && [...text].length <= 8 ? [button(`Cut “${text}” as lettering`, () => hangIt(plaque(text), 'lacquer', [`Cut “${text}” from brush calligraphy`]), { class: 'chip' })] : []), ...(text ? [button('Ask Claude instead', () => { engine = 'claude'; pick.sync(); show(); }, { class: 'chip' })] : []));
      return hangIt(r.recipe, r.finish, r.notes);
    }
    if (!text) return say('Describe an ornament first.');
    if (busy) { busy.abort(); return; }
    key = keyBox.value.trim();
    if (!key) { keyBox.focus(); return say('Paste your Claude API key first.'); }
    try { if (keep.checked) localStorage.setItem(KEY, key); else localStorage.removeItem(KEY); } catch { /* private window */ }
    busy = new AbortController(); go.textContent = 'Stop'; say('Claude is thinking about the shape…');
    const api = await import('../prompt/claude');
    try {
      const r = await api.askClaude(key, text, (n) => say(`Claude is building it: ${n.toLocaleString('en')} characters so far`), busy.signal);
      hangIt(r, 'lacquer', ['Designed by Claude']);
    } catch (e) { say(api.explain(e)); } finally { busy = null; go.textContent = 'Make it'; }
  };

  const keyBox = h('input', { type: 'password', value: key, autocomplete: 'off', spellcheck: false, placeholder: 'sk-ant-…' }), keep = h('input', { type: 'checkbox', checked: !!key, onchange: () => { if (!keep.checked) try { localStorage.removeItem(KEY); } catch { /* private window */ } } });
  const reply = h('textarea', { rows: 3, placeholder: '{ "name": …, "parts": [ … ] }', spellcheck: false });
  const panes: Record<Engine, HTMLElement> = {
    local: h('p', { class: 'note' }, `Runs in your browser, no account. It knows ${LIBRARY.length} things, plus surnames, colours, finishes and shapes, in English and Chinese.`),
    claude: h('div', { class: 'stack tight' }, h('label', { class: 'field' }, h('span', {}, 'Claude API key'), keyBox), h('label', { class: 'check' }, keep, ' Remember it in this browser'),
      h('p', { class: 'note' }, 'For anything the built-in maker can’t picture. Your key and prompt go straight to Anthropic and nowhere else. Each ornament is billed to your account. Uses Claude Opus 5.6.')),
    paste: h('div', { class: 'stack tight' }, h('p', { class: 'note' }, 'Use whichever AI you already have. Copy the brief, paste it there, then bring the answer back.'),
      button('Copy the brief', async () => { try { await navigator.clipboard.writeText(`${BRIEF}\n\nDesign this ornament: ${wish.value.trim() || wish.placeholder}`); toast('Copied. Paste it into any AI chat.'); } catch { say('Your browser blocked copying. Allow clipboard access and try again.'); } }, { class: 'btn' }),
      h('label', { class: 'field' }, h('span', {}, 'Its answer'), reply),
      button('Hang it', () => { try { const v = validateRecipe(extractJson(reply.value)); if (!v.recipe) return say(`That recipe needs fixing: ${v.errors.slice(0, 2).join('. ')}.`); reply.value = ''; hangIt(v.recipe, 'lacquer', ['Built from your recipe']); } catch (e) { say((e as Error).message); } }, { class: 'btn solid' })),
  };
  const pick = choice<Engine>('engine', 'Made by', [{ id: 'local', label: 'Built in' }, { id: 'claude', label: 'Claude' }, { id: 'paste', label: 'Any AI' }], () => engine, (v) => { engine = v; show(); });
  const show = () => { for (const [k, p] of Object.entries(panes)) p.hidden = k !== engine; go.hidden = engine === 'paste'; fill(status); };
  show();

  const el = h('section', { class: 'maker' },
    h('form', { onsubmit: (e: Event) => { e.preventDefault(); void run(); } }, h('label', { for: 'wish' }, 'Describe an ornament'), h('div', { class: 'ask' }, wish, go)),
    h('div', { class: 'chips ideas' }, IDEAS.map((t) => button(t, () => { wish.value = t; if (engine === 'paste') return; if (engine === 'local') void run(); else wish.focus(); }, { class: 'chip', lang: /\p{Script=Han}{3}/u.test(t) ? 'zh' : undefined }))),
    status, pick.el, ...Object.values(panes));
  return { el };
}
