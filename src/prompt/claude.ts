/**
 * Optional: open-ended prompts through the Claude API with the visitor's own key.
 * The key goes from this browser straight to api.anthropic.com and nowhere else.
 */
import Anthropic from '@anthropic-ai/sdk';
import { tr } from '../i18n';
import { validateRecipe } from '../sdf/validate';
import type { Recipe } from '../sdf/types';
import { BRIEF, extractJson } from './brief';

export const MODEL = 'claude-opus-5-6';

export async function askClaude(apiKey: string, wish: string, onProgress: (chars: number) => void, signal?: AbortSignal): Promise<Recipe> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: 'user', content: `Design this ornament: ${wish}` }];
  for (let attempt = 0; ; attempt++) {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 32000,
      system: BRIEF,
      output_config: { effort: 'medium' },
      // If a safety classifier declines, retry on the fallback the API picks for that category.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages,
    }, { signal });
    let n = 0;
    stream.on('text', (t) => onProgress((n += t.length)));
    const reply = await stream.finalMessage();
    if (reply.stop_reason === 'refusal') throw new Error(tr('Claude declined that one. Try describing a different ornament.', 'Claude 不愿意做这个。换一个描述试试。'));
    if (reply.stop_reason === 'max_tokens') throw new Error(tr('That ornament got too complicated. Ask for something simpler.', '这个造型太复杂了，换个简单一点的吧。'));
    const text = reply.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    let problems: string[];
    try {
      const v = validateRecipe(extractJson(text));
      if (v.recipe) return v.recipe;
      problems = v.errors;
    } catch (e) { problems = [(e as Error).message]; }
    if (attempt === 1) throw new Error(tr(`Claude’s recipe did not fit the format: ${problems[0]}`, `Claude 写的配方格式不对：${problems[0]}`));
    messages.push({ role: 'assistant', content: reply.content as Anthropic.Beta.BetaContentBlockParam[] }, { role: 'user', content: `That recipe has problems. Fix them and send the whole JSON object again:\n- ${problems.join('\n- ')}` });
  }
}

export function explain(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return tr('That key was not accepted. Check it in the Claude Console and paste it again.', '这个密钥没有通过。请到 Claude Console 核对后重新贴上。');
  if (e instanceof Anthropic.PermissionDeniedError) return tr('That key is not allowed to use this model.', '这个密钥没有使用该模型的权限。');
  if (e instanceof Anthropic.RateLimitError) return tr('Too many requests on this key just now. Wait a minute and try again.', '这个密钥刚才用得太频繁了，等一分钟再试。');
  if (e instanceof Anthropic.APIUserAbortError) return tr('Stopped.', '已停止。');
  if (e instanceof Anthropic.APIConnectionError) return tr('Could not reach the Claude API. Check your connection.', '连不上 Claude API，请检查网络。');
  if (e instanceof Anthropic.APIError) return tr(`The Claude API answered with an error: ${e.message}`, `Claude API 返回了错误：${e.message}`);
  return (e as Error).message;
}
