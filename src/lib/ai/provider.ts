import "server-only";

import { z } from "zod";

export type AiErrorCode = "not_configured" | "auth" | "rate_limited" | "overloaded" | "credit" | "timeout" | "bad_output" | "unknown";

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

const API = "https://api.anthropic.com/v1/messages";
export const DEFAULT_MODEL = "claude-haiku-5-5";

/** Whether AI marking can run on this server at all. */
export function aiConfigured(): boolean {
  return (process.env.AI_PROVIDER || "anthropic").toLowerCase() === "anthropic" && Boolean(process.env.ANTHROPIC_API_KEY);
}

/**
 * Asks Claude for a JSON object that matches `schema`, by forcing one tool call
 * (structured output). Provider and model come from AI_PROVIDER and AI_MODEL, so
 * a better model is a settings change; the key is read on the server only.
 */
export async function callStructured<T extends z.ZodType>(call: StructuredCall<T>): Promise<StructuredResult<z.infer<T>>> {
  const provider = (process.env.AI_PROVIDER || "anthropic").toLowerCase();
  const key = process.env.ANTHROPIC_API_KEY;
  if (provider !== "anthropic" || !key) throw new AiError("not_configured", "no provider");
  const model = process.env.AI_MODEL || DEFAULT_MODEL;

  const { $schema: _ignored, ...inputSchema } = z.toJSONSchema(call.schema) as Record<string, unknown>;
  void _ignored;

  let res: Response;
  try {
    res = await fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model,
        max_tokens: call.maxTokens ?? 3000,
        system: call.system,
        messages: [{ role: "user", content: call.user }],
        tools: [{ name: call.toolName, description: call.toolDescription, input_schema: inputSchema }],
        tool_choice: { type: "tool", name: call.toolName },
      }),
      signal: AbortSignal.timeout(55_000),
    });
  } catch (e) {
    if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) throw new AiError("timeout", "timeout");
    throw new AiError("unknown", "network");
  }

  if (!res.ok) {
    const body = (await res.text().catch(() => "")).toLowerCase();
    if (res.status === 401 || res.status === 403) throw new AiError("auth", `http ${res.status}`);
    if (res.status === 429) throw new AiError("rate_limited", "429");
    if (res.status === 529 || res.status === 503) throw new AiError("overloaded", String(res.status));
    if (res.status === 400 && body.includes("credit")) throw new AiError("credit", "credit");
    if (res.status === 402) throw new AiError("credit", "402");
    throw new AiError("unknown", `http ${res.status}`);
  }

  const json = (await res.json().catch(() => null)) as {
    content?: { type: string; name?: string; input?: unknown }[];
    usage?: { input_tokens?: number; output_tokens?: number };
    model?: string;
  } | null;
  const block = json?.content?.find((c) => c.type === "tool_use" && c.name === call.toolName);
  const parsed = call.schema.safeParse(block?.input);
  if (!parsed.success) throw new AiError("bad_output", "schema");
  return {
    data: parsed.data,
    model: json?.model ?? model,
    usage: { input: json?.usage?.input_tokens ?? 0, output: json?.usage?.output_tokens ?? 0 },
  };
}
