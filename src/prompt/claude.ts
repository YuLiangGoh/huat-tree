/**
 * Optional: open-ended prompts through the Claude API with the visitor's own key.
 * The key goes from this browser straight to api.anthropic.com and nowhere else.
 */
import Anthropic from '@anthropic-ai/sdk';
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
    if (reply.stop_reason === 'refusal') throw new Error('Claude declined that one. Try describing a different ornament.');
    if (reply.stop_reason === 'max_tokens') throw new Error('That ornament got too complicated. Ask for something simpler.');
    const text = reply.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    let problems: string[];
    try {
      const v = validateRecipe(extractJson(text));
      if (v.recipe) return v.recipe;
      problems = v.errors;
    } catch (e) { problems = [(e as Error).message]; }
    if (attempt === 1) throw new Error(`Claude’s recipe did not fit the format: ${problems[0]}`);
    messages.push({ role: 'assistant', content: reply.content as Anthropic.Beta.BetaContentBlockParam[] }, { role: 'user', content: `That recipe has problems. Fix them and send the whole JSON object again:\n- ${problems.join('\n- ')}` });
  }
}

export function explain(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return 'That key was not accepted. Check it in the Claude Console and paste it again.';
  if (e instanceof Anthropic.PermissionDeniedError) return 'That key is not allowed to use this model.';
  if (e instanceof Anthropic.RateLimitError) return 'Too many requests on this key just now. Wait a minute and try again.';
  if (e instanceof Anthropic.APIUserAbortError) return 'Stopped.';
  if (e instanceof Anthropic.APIConnectionError) return 'Could not reach the Claude API. Check your connection.';
  if (e instanceof Anthropic.APIError) return `The Claude API answered with an error: ${e.message}`;
  return (e as Error).message;
}
