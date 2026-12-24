import "server-only";

import { z } from "zod";

export type AiErrorCode = "not_configured" | "auth" | "rate_limited" | "daily_limit" | "overloaded" | "credit" | "timeout" | "bad_output" | "unknown";

export class AiError extends Error {
  constructor(
    public code: AiErrorCode,
    message: string,
  ) {
    super(message);
  }
}

/** What the learner is told for each failure; no provider detail leaks into the page. */
export const AI_ERROR_MESSAGE: Record<AiErrorCode, string> = {
  not_configured: "Tính năng chữa bài bằng AI chưa được bật trên máy chủ này.",
  auth: "Máy chủ chưa đăng nhập được vào dịch vụ AI. Vui lòng báo quản trị viên.",
  rate_limited: "Dịch vụ AI đang nhận quá nhiều yêu cầu. Bạn thử lại sau vài phút nhé.",
  daily_limit: "Hôm nay cả hệ thống đã dùng hết lượt chấm miễn phí. Bài của bạn vẫn được giữ: mai gửi lại, hoặc dùng nút “Chép bài để nhờ AI chấm” bên dưới.",
  overloaded: "Dịch vụ AI đang quá tải. Bạn thử lại sau ít phút nhé.",
  credit: "Hạn mức AI của hệ thống đã hết. Bài của bạn vẫn được giữ, hãy thử lại sau khi quản trị viên nạp thêm.",
  timeout: "AI trả lời quá lâu. Bài của bạn vẫn được giữ, hãy thử lại.",
  bad_output: "AI trả về kết quả không đọc được. Bạn thử gửi lại giúp mình nhé.",
  unknown: "Chưa chữa được bài lúc này. Bài của bạn vẫn được giữ, hãy thử lại sau.",
};

export interface StructuredCall<T extends z.ZodType> {
  system: string;
  user: string;
  toolName: string;
  toolDescription: string;
  schema: T;
  maxTokens?: number;
}
export interface StructuredResult<T> {
  data: T;
  model: string;
  usage: { input: number; output: number };
}

export const DEFAULT_MODEL = { anthropic: "claude-haiku-5-5", groq: "openai/gpt-oss-120b" } as const;
type ProviderName = keyof typeof DEFAULT_MODEL;

/** AI_PROVIDER if it is set, otherwise whichever provider has a key. */
function provider(): { name: ProviderName; key: string } | null {
  const keys = { anthropic: process.env.ANTHROPIC_API_KEY, groq: process.env.GROQ_API_KEY };
  const wanted = process.env.AI_PROVIDER?.toLowerCase();
  const name = wanted || (keys.anthropic ? "anthropic" : "groq");
  if (name !== "anthropic" && name !== "groq") return null;
  const key = keys[name]?.trim();
  return key ? { name, key } : null;
}

/** Whether the site can mark answers itself; pages hide its button when it cannot. */
export function aiConfigured(): boolean {
  return provider() !== null;
}

type JsonSchema = {
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
  maxLength?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
  description?: string;
  [k: string]: unknown;
};

/** Cuts text and lists that run over the schema's limits, and keeps numbers in range, instead of losing the whole answer. */
export function fitToSchema(schema: JsonSchema, value: unknown): unknown {
  if (typeof value === "string") return schema.maxLength ? value.slice(0, schema.maxLength) : value;
  if (typeof value === "number") return Math.min(schema.maximum ?? value, Math.max(schema.minimum ?? value, value));
  if (Array.isArray(value)) return value.slice(0, schema.maxItems ?? value.length).map((v) => fitToSchema(schema.items ?? {}, v));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fitToSchema(schema.properties?.[k] ?? {}, v)]));
  }
  return value;
}

const LIMITS = ["minLength", "maxLength", "minimum", "maximum", "minItems", "maxItems"];

/** Groq's strict mode takes the shape only, so the limits move into the descriptions. */
export function shapeOnly(schema: JsonSchema): JsonSchema {
  const limits = LIMITS.filter((l) => l in schema).map((l) => `${l} ${schema[l]}`);
  const out = Object.fromEntries(Object.entries(schema).filter(([k]) => !LIMITS.includes(k))) as JsonSchema;
  if (limits.length) out.description = [schema.description, `(${limits.join(", ")})`].filter(Boolean).join(" ");
  if (schema.items) out.items = shapeOnly(schema.items);
  if (schema.properties) out.properties = Object.fromEntries(Object.entries(schema.properties).map(([k, v]) => [k, shapeOnly(v)]));
  return out;
}

interface Reply {
  value: unknown;
  model?: string;
  input?: number;
  output?: number;
}

interface Adapter {
  url: string;
  headers(key: string): Record<string, string>;
  body(call: StructuredCall<z.ZodType>, model: string, schema: JsonSchema): unknown;
  read(json: unknown, call: StructuredCall<z.ZodType>): Reply;
}

const ADAPTERS: Record<ProviderName, Adapter> = {
  /** Claude: one forced tool call whose input is the answer. */
  anthropic: {
    url: "https://api.anthropic.com/v1/messages",
    headers: (key) => ({ "x-api-key": key, "anthropic-version": "2023-06-01" }),
    body: (call, model, schema) => ({
      model,
      max_tokens: call.maxTokens ?? 3000,
      system: call.system,
      messages: [{ role: "user", content: call.user }],
      tools: [{ name: call.toolName, description: call.toolDescription, input_schema: schema }],
      tool_choice: { type: "tool", name: call.toolName },
    }),
    read: (json, call) => {
      const r = json as {
        content?: { type: string; name?: string; input?: unknown }[];
        usage?: { input_tokens?: number; output_tokens?: number };
        model?: string;
      } | null;
      const block = r?.content?.find((c) => c.type === "tool_use" && c.name === call.toolName);
      return { value: block?.input, model: r?.model, input: r?.usage?.input_tokens, output: r?.usage?.output_tokens };
    },
  },
  /** Groq: a JSON answer held to the schema. The free plan counts the reserved output against a small per-minute limit. */
  groq: {
    url: "https://api.groq.com/openai/v1/chat/completions",
    headers: (key) => ({ authorization: `Bearer ${key}` }),
    body: (call, model, schema) => ({
      model,
      max_completion_tokens: (call.maxTokens ?? 3000) + 1000,
      reasoning_effort: "low",
      temperature: 0.2,
      messages: [
        { role: "system", content: call.system },
        { role: "user", content: call.user },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: call.toolName, description: call.toolDescription, strict: true, schema: shapeOnly(schema) },
      },
    }),
    read: (json) => {
      const r = json as {
        choices?: { message?: { content?: string | null } }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
        model?: string;
      } | null;
      let value: unknown;
      try {
        value = JSON.parse(r?.choices?.[0]?.message?.content ?? "");
      } catch {
        value = undefined;
      }
      return { value, model: r?.model, input: r?.usage?.prompt_tokens, output: r?.usage?.completion_tokens };
    },
  },
};

function httpError(status: number, body: string): AiError {
  const text = body.toLowerCase();
  if (status === 401 || status === 403) return new AiError("auth", `http ${status}`);
  if (status === 429 && /per day|\(tpd\)|\(rpd\)/.test(text)) return new AiError("daily_limit", "429 day");
  // Groq answers 413 when one request is larger than what is left of the minute.
  if (status === 429 || status === 413) return new AiError("rate_limited", String(status));
  if (status === 529 || status === 503) return new AiError("overloaded", String(status));
  if (status === 402 || (status === 400 && text.includes("credit"))) return new AiError("credit", String(status));
  if (status === 400 && text.includes("json_validate_failed")) return new AiError("bad_output", "schema");
  return new AiError("unknown", `http ${status}`);
}

/**
 * Asks the configured AI for a JSON object that matches `schema`. Provider and
 * model come from settings (AI_PROVIDER, AI_MODEL and the provider's key), and
 * the key is read on the server only.
 */
export async function callStructured<T extends z.ZodType>(call: StructuredCall<T>): Promise<StructuredResult<z.infer<T>>> {
  const p = provider();
  if (!p) throw new AiError("not_configured", "no provider");
  const adapter = ADAPTERS[p.name];
  const model = process.env.AI_MODEL || DEFAULT_MODEL[p.name];

  const { $schema: _ignored, ...jsonSchema } = z.toJSONSchema(call.schema) as JsonSchema;
  void _ignored;

  let res: Response;
  try {
    res = await fetch(adapter.url, {
      method: "POST",
      headers: { "content-type": "application/json", ...adapter.headers(p.key) },
      body: JSON.stringify(adapter.body(call, model, jsonSchema)),
      signal: AbortSignal.timeout(55_000),
    });
  } catch (e) {
    if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) throw new AiError("timeout", "timeout");
    throw new AiError("unknown", "network");
  }
  if (!res.ok) {
    const error = httpError(res.status, await res.text().catch(() => ""));
    // Names the provider and status for the site owner's logs; never the key or the learner's text.
    console.error(`AI marking failed: ${p.name} ${model} HTTP ${res.status} (${error.code})`);
    throw error;
  }

  const reply = adapter.read(await res.json().catch(() => null), call);
  const parsed = call.schema.safeParse(fitToSchema(jsonSchema, reply.value));
  if (!parsed.success) throw new AiError("bad_output", "schema");
  return { data: parsed.data, model: reply.model ?? model, usage: { input: reply.input ?? 0, output: reply.output ?? 0 } };
}
