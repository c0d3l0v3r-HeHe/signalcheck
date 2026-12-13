// Minimal client for any OpenAI-compatible chat API (Groq free tier by default, or Ollama locally).
import { z } from "zod";
import { CallLog } from "./types";

export function llmConfig() {
  const baseUrl = (process.env.LLM_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/$/, "");
  return {
    baseUrl,
    apiKey: process.env.LLM_API_KEY || process.env.GROQ_API_KEY || "",
    fast: process.env.MODEL_FAST || "openai/gpt-oss-20b",
    smart: process.env.MODEL_SMART || "openai/gpt-oss-120b",
    alt: process.env.MODEL_ALT || "qwen/qwen3.8-27b", // third reader for label agreement (a different model family)
    whisper: process.env.MODEL_WHISPER || "whisper-large-v3-turbo",
    isGroq: baseUrl.includes("groq.com"),
    isLocal: /localhost|127\.0\.0\.1/.test(baseUrl),
  };
}

export function liveAvailable() {
  const c = llmConfig();
  return Boolean(c.apiKey) || c.isLocal;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class LlmError extends Error {
  constructor(message: string, public busy = false) {
    super(message);
  }
}

/**
 * Ask a model for JSON matching `schema`. Retries on rate limits and on invalid JSON
 * (feeding the validation error back to the model once). Every call is logged.
 */
export async function askJson<T>(opts: {
  agent: string;
  target: string;
  model: string;
  system: string;
  user: string;
  schema: z.ZodType<T>;
  log: CallLog[];
  maxTokens?: number;
  temperature?: number;
  fallbackModel?: string; // another model (own rate-limit bucket) to switch to if the provider stays busy
  onWait?: (seconds: number, model: string) => void;
}): Promise<T> {
  const cfg = llmConfig();
  const messages: { role: string; content: string }[] = [
    { role: "system", content: opts.system },
    { role: "user", content: opts.user },
  ];
  let retries = 0;
  let lastError = "";

  // Bad-JSON retries and rate-limit waits are counted separately: free tiers often ask us to wait, which is not a failure.
  let badReplies = 0;
  let waits = 0;
  let model = opts.model;
  let switched = false;
  while (badReplies < 3 && waits < 8) {
    if (waits >= 4 && opts.fallbackModel && !switched && opts.fallbackModel !== model) {
      model = opts.fallbackModel; // the first model is still rate limited: try one with its own budget
      switched = true;
    }
    const started = Date.now();
    const body: Record<string, unknown> = {
      model,
      messages,
      temperature: opts.temperature ?? 0,
      response_format: { type: "json_object" },
      max_completion_tokens: opts.maxTokens ?? 2500, // Groq counts this against the per-minute token budget
    };
    if (cfg.isGroq && model.includes("gpt-oss")) body.reasoning_effort = "low";

    let res: Response;
    try {
      res = await fetch(`${cfg.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.apiKey || "none"}` },
        body: JSON.stringify(body),
      });
    } catch (e) {
      lastError = `Could not reach the model provider (${(e as Error).message})`;
      waits++;
      retries++;
      await sleep(1500);
      continue;
    }

    if (res.status === 429 || res.status >= 500) {
      lastError = `Provider returned ${res.status}`;
      waits++;
      retries++;
      const ms = waitFor(res, waits);
      opts.onWait?.(Math.round(ms / 1000), model);
      await sleep(ms);
      continue;
    }
    if (!res.ok) {
      const text = await res.text();
      throw new LlmError(`Provider returned ${res.status}: ${text.slice(0, 300)}`);
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    opts.log.push({
      agent: opts.agent,
      model,
      target: opts.target,
      promptTokens: data.usage?.prompt_tokens ?? 0,
      completionTokens: data.usage?.completion_tokens ?? 0,
      ms: Date.now() - started,
      retries,
    });

    const content = data.choices?.[0]?.message?.content ?? "";
    let parsed: unknown;
    try {
      parsed = JSON.parse(content.replace(/^```(json)?|```$/g, "").trim());
    } catch {
      lastError = "The model did not return valid JSON";
      badReplies++;
      messages.push({ role: "assistant", content }, { role: "user", content: "That was not valid JSON. Reply with the JSON object only." });
      retries++;
      continue;
    }
    const check = opts.schema.safeParse(parsed);
    if (check.success) return check.data;
    lastError = "The model's JSON did not match the expected shape";
    badReplies++;
    messages.push(
      { role: "assistant", content },
      { role: "user", content: `Your JSON did not match the schema: ${check.error.message.slice(0, 600)}. Reply with corrected JSON only.` }
    );
    retries++;
  }
  throw new LlmError(`${opts.agent} failed on ${opts.target}: ${lastError}`, waits >= 8);
}

/** How long to wait after a 429/5xx: Groq's retry-after or token-reset header, else a growing backoff. */
function waitFor(res: Response, n: number) {
  const parse = (v: string | null) => {
    if (!v) return 0;
    if (/^\d+(\.\d+)?$/.test(v)) return Number(v) * 1000;
    let ms = 0;
    for (const [, num, unit] of v.matchAll(/([\d.]+)(ms|m|s|h)/g)) ms += Number(num) * ({ ms: 1, s: 1000, m: 60000, h: 3600000 } as Record<string, number>)[unit];
    return ms;
  };
  const hinted = Math.max(parse(res.headers.get("retry-after")), parse(res.headers.get("x-ratelimit-reset-tokens")));
  return Math.min((hinted || 3000 * n) + 300 + Math.random() * 700, 30000);
}

/** Run async jobs with a small concurrency limit, to stay inside free-tier rate limits. */
export async function pool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    })
  );
  return out;
}

/** Speech to text with Whisper on the same provider. Returns timed segments; speakers are assigned by the founder. */
export async function transcribe(file: File): Promise<{ segments: { start: number; end: number; text: string }[]; duration: number; ms: number; model: string }> {
  const cfg = llmConfig();
  const form = new FormData();
  form.append("file", file, file.name || "interview.webm");
  form.append("model", cfg.whisper);
  form.append("response_format", "verbose_json");
  form.append("temperature", "0");
  const started = Date.now();
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(`${cfg.baseUrl}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.apiKey || "none"}` },
      body: form,
    });
    if (res.status === 429 || res.status >= 500) {
      if (attempt === 4) throw new LlmError(`Speech-to-text provider returned ${res.status}`, true);
      await sleep(waitFor(res, attempt));
      continue;
    }
    if (!res.ok) throw new LlmError(`Speech-to-text failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
    const data = (await res.json()) as { duration?: number; text?: string; segments?: { start: number; end: number; text: string }[] };
    const segments = (data.segments?.length ? data.segments : [{ start: 0, end: data.duration ?? 0, text: data.text ?? "" }])
      .map((s) => ({ start: s.start, end: s.end, text: s.text.trim() }))
      .filter((s) => s.text);
    return { segments, duration: data.duration ?? 0, ms: Date.now() - started, model: cfg.whisper };
  }
  throw new LlmError("Speech-to-text failed", true);
}
