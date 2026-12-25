/**
 * Optional AI hint layer for Rootcause.
 *
 * When AI_PROVIDER and AI_API_KEY are set, the server asks the provider for a
 * short hint for one skill. In every other case, and on any provider error,
 * it returns the curated hint from the content graph. The app therefore works
 * fully without AI.
 */

import { curatedHint, getSkill } from '../src/shared/engine.ts';

/** Hint text and where it came from. */
export interface HintResponse {
  text: string;
  source: 'curated' | 'ai';
}

interface AiConfig {
  provider: 'openai' | 'gemini';
  apiKey: string;
  model: string;
}

const MAX_HINT_LENGTH = 600;
const AI_TIMEOUT_MS = 8000;

/** Read AI settings from the environment. Returns null when AI is off or incomplete. */
function readAiConfig(): AiConfig | null {
  const provider = (process.env.AI_PROVIDER ?? '').trim().toLowerCase();
  const apiKey = (process.env.AI_API_KEY ?? '').trim();
  if (!apiKey) return null;
  if (provider === 'openai') {
    return { provider, apiKey, model: (process.env.AI_MODEL ?? '').trim() || 'gpt-4o-mini' };
  }
  if (provider === 'gemini') {
    return { provider, apiKey, model: (process.env.AI_MODEL ?? '').trim() || 'gemini-2.0-flash' };
  }
  return null;
}

/** True when the AI hint layer is configured. */
export function aiConfigured(): boolean {
  return readAiConfig() !== null;
}

/** Keep model output short, plain, and free of markdown decoration. */
function cleanHint(raw: string): string {
  const text = raw
    .replace(/[*_#`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= MAX_HINT_LENGTH) return text;
  return `${text.slice(0, MAX_HINT_LENGTH - 1).trimEnd()}…`;
}

/** Build the instruction shared by both providers. */
function buildPrompt(skillId: string): string {
  const skill = getSkill(skillId);
  return [
    'You are a patient middle-school math tutor.',
    `Write one short hint (max 70 words) that helps a student who is stuck on: ${skill.name}.`,
    `What it covers: ${skill.description}`,
    `Use this as a base: ${skill.tip}`,
    'Use simple words. Give one small example or one first step. Do not give a final quiz answer.',
    'Return plain text only.',
  ].join(' ');
}

async function askOpenAi(config: AiConfig, skillId: string): Promise<string> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: [{ role: 'user', content: buildPrompt(skillId) }],
      max_tokens: 160,
      temperature: 0.4,
    }),
    signal: AbortSignal.timeout(AI_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`OpenAI returned ${response.status}`);
  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('OpenAI returned no content');
  return content;
}

async function askGemini(config: AiConfig, skillId: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-goog-api-key': config.apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildPrompt(skillId) }] }],
      generationConfig: { maxOutputTokens: 160, temperature: 0.4 },
    }),
    signal: AbortSignal.timeout(AI_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Gemini returned ${response.status}`);
  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const content = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('');
  if (!content) throw new Error('Gemini returned no content');
  return content;
}

/**
 * Return a hint for one skill. Never throws.
 *
 * @param skillId - Skill identifier from the topic closure.
 * @returns Hint text and its source.
 */
export async function hintForSkill(skillId: string): Promise<HintResponse> {
  const config = readAiConfig();
  if (!config) return { text: curatedHint(skillId), source: 'curated' };
  try {
    const raw = config.provider === 'openai' ? await askOpenAi(config, skillId) : await askGemini(config, skillId);
    const text = cleanHint(raw);
    if (text.length < 20) return { text: curatedHint(skillId), source: 'curated' };
    return { text, source: 'ai' };
  } catch (error) {
    console.error('[ai] hint failed', error instanceof Error ? error.message : error);
    return { text: curatedHint(skillId), source: 'curated' };
  }
}
