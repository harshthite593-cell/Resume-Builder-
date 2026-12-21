import { getBrowserStorage, type DraftStore } from '../resume/storage';

export interface AiSettings {
  apiKey: string;
  baseUrl: string;
  model: string;
}

export const AI_SETTINGS_KEY = 'resume-builder:ai-settings:v1';

export const AI_PRESETS = [
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    hint: 'Uses an OpenAI API key from platform.openai.com.',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini',
    hint: 'One key for many model providers (openrouter.ai).',
  },
  {
    id: 'groq',
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    hint: 'Fast open models via console.groq.com.',
  },
  {
    id: 'custom',
    label: 'Custom endpoint',
    baseUrl: '',
    model: '',
    hint: 'Any server that implements the OpenAI-compatible /chat/completions API.',
  },
] as const;

export type AiPresetId = (typeof AI_PRESETS)[number]['id'];

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class AiRequestError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'AiRequestError';
    this.status = status;
  }
}

export function createDefaultAiSettings(): AiSettings {
  return { apiKey: '', baseUrl: AI_PRESETS[0].baseUrl, model: AI_PRESETS[0].model };
}

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function isAiConfigured(settings: AiSettings): boolean {
  return Boolean(settings.apiKey.trim() && normalizeBaseUrl(settings.baseUrl) && settings.model.trim());
}

export function loadAiSettings(store?: DraftStore | null): AiSettings {
  const target = store === undefined ? getBrowserStorage() : store;
  if (!target) return createDefaultAiSettings();
  try {
    const raw = target.getItem(AI_SETTINGS_KEY);
    if (!raw) return createDefaultAiSettings();
    const parsed = JSON.parse(raw) as Partial<AiSettings> | null;
    if (!parsed || typeof parsed !== 'object') return createDefaultAiSettings();
    return {
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      baseUrl: typeof parsed.baseUrl === 'string' ? parsed.baseUrl : createDefaultAiSettings().baseUrl,
      model: typeof parsed.model === 'string' ? parsed.model : createDefaultAiSettings().model,
    };
  } catch {
    return createDefaultAiSettings();
  }
}

export function saveAiSettings(settings: AiSettings, store?: DraftStore | null): boolean {
  const target = store === undefined ? getBrowserStorage() : store;
  if (!target) return false;
  try {
    target.setItem(AI_SETTINGS_KEY, JSON.stringify({
      apiKey: settings.apiKey.trim(),
      baseUrl: normalizeBaseUrl(settings.baseUrl),
      model: settings.model.trim(),
    }));
    return true;
  } catch {
    return false;
  }
}

export function clearAiSettings(store?: DraftStore | null): void {
  const target = store === undefined ? getBrowserStorage() : store;
  if (!target) return;
  try {
    target.removeItem(AI_SETTINGS_KEY);
  } catch {
    // Ignore storage errors while clearing.
  }
}

function describeHttpError(status: number, detail: string): string {
  const suffix = detail ? `: ${detail.slice(0, 200)}` : '';
  if (status === 401 || status === 403) return `The AI service rejected your API key (${status}). Check the key in AI settings.`;
  if (status === 404) return `The AI endpoint was not found (404). Check the base URL and model name in AI settings.${suffix}`;
  if (status === 429) return 'The AI service is rate-limiting requests (429). Wait a moment and try again.';
  if (status >= 500) return `The AI service had a server error (${status}). Please try again shortly.`;
  return `AI request failed (${status})${suffix}`;
}

export async function chatCompletion({ settings, messages, temperature = 0.3, maxTokens = 2500, signal }: {
  settings: AiSettings;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
}): Promise<string> {
  if (!isAiConfigured(settings)) {
    throw new AiRequestError('Add your AI API key, base URL, and model in AI settings first.');
  }
  const base = normalizeBaseUrl(settings.baseUrl);
  if (!/^https?:\/\//i.test(base)) {
    throw new AiRequestError('Base URL must start with https:// (or http://localhost for local models).');
  }

  let response: Response;
  try {
    response = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: settings.model.trim(),
        messages,
        temperature,
        max_tokens: maxTokens,
      }),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new AiRequestError('Could not reach the AI service. Check your internet connection and the base URL in AI settings.');
  }

  if (!response.ok) {
    let detail = '';
    try {
      const data = await response.json() as { error?: { message?: string }; message?: string };
      detail = data?.error?.message || data?.message || '';
    } catch {
      try {
        detail = await response.text();
      } catch {
        detail = '';
      }
    }
    throw new AiRequestError(describeHttpError(response.status, detail), response.status);
  }

  let data: {
    choices?: { message?: { content?: string | { type?: string; text?: string }[] } }[];
  };
  try {
    data = await response.json();
  } catch {
    throw new AiRequestError('The AI service returned a response that was not valid JSON.');
  }
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map(part => (typeof part?.text === 'string' ? part.text : '')).join('');
  }
  throw new AiRequestError('The AI service returned an unexpected response format.');
}

/** Pulls the first JSON object/array out of a model reply, tolerating code fences or extra prose. */
export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    // Fall through to brace scanning.
  }
  const starts = [candidate.indexOf('{'), candidate.indexOf('[')].filter(i => i >= 0);
  if (!starts.length) throw new AiRequestError('The AI reply did not contain JSON. Please try again.');
  const start = Math.min(...starts);
  const open = candidate[start];
  const close = open === '{' ? '}' : ']';
  const end = candidate.lastIndexOf(close);
  if (end <= start) throw new AiRequestError('The AI reply contained incomplete JSON. Please try again.');
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    throw new AiRequestError('The AI reply was not valid JSON. Please try again.');
  }
}

export async function testAiConnection(settings: AiSettings): Promise<string> {
  const reply = await chatCompletion({
    settings,
    messages: [
      { role: 'system', content: 'You are a connectivity test. Reply with OK only.' },
      { role: 'user', content: 'Say OK.' },
    ],
    temperature: 0,
    maxTokens: 10,
  });
  return reply.trim().slice(0, 60) || 'OK';
}
