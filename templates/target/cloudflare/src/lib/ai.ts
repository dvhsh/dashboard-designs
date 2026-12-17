/**
 * @file ai.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Workers AI: a text helper over the AI binding and the example summarize route.
 * @whererun [SERVER]
 */

import { z } from "zod";
import { DEFAULT_MAX_TOKENS, MAX_PROMPT_BYTES, TEXT_MODEL } from "@/constants/ai";
import { maybeBindings } from "@/lib/cloudflare/env";
import { AppError } from "@/lib/errors";
import { defineRoute, type RouteDeps } from "@/lib/http/define-route";

/** The part of the AI binding this helper uses. */
export type AiLike = {
  run: (
    model: string,
    input: { messages: { role: "system" | "user"; content: string }[]; max_tokens: number },
  ) => Promise<unknown>;
};

/**
 * The Worker's AI binding.
 * @param env The bindings; undefined outside a Worker request.
 * @throws AppError UNAVAILABLE when there is no binding (no Worker context, or AI not bound).
 */
export const workerAi = (env: () => CloudflareEnv | undefined = maybeBindings): AiLike => {
  const ai = (env() as { AI?: AiLike } | undefined)?.AI;
  if (!ai) throw new AppError("UNAVAILABLE", "AI is not available right now.");
  return ai;
};

/**
 * One prompt in, one reply out, on the text model.
 * @param prompt Untrusted text, at most 8 KiB.
 * @param opts Optional system message and reply cap.
 * @param deps The AI binding; the Worker's by default.
 * @throws AppError VALIDATION for an oversized prompt, UNAVAILABLE when there is no AI binding or
 *   the model returns no text.
 */
export const runText = async (
  prompt: string,
  opts: { system?: string; maxTokens?: number } = {},
  deps: { ai: () => AiLike } = { ai: () => workerAi() },
): Promise<string> => {
  if (new TextEncoder().encode(prompt).length > MAX_PROMPT_BYTES)
    throw new AppError("VALIDATION", "That text is too long.");
  const messages = [
    ...(opts.system ? [{ role: "system" as const, content: opts.system }] : []),
    { role: "user" as const, content: prompt },
  ];
  const reply = await deps.ai().run(TEXT_MODEL, {
    messages,
    max_tokens: opts.maxTokens ?? DEFAULT_MAX_TOKENS,
  });
  const text = (reply as { response?: unknown } | null)?.response;
  if (typeof text !== "string") throw new AppError("UNAVAILABLE", "The model gave no answer.");
  return text;
};

const summarizeBody = z.object({ text: z.string().min(1) });

/**
 * POST /api/ai/summarize: `{ text }` in, `{ summary }` out. Signed-in users and keys with
 * `ai:use`, 10 per minute each.
 * @param deps defineRoute overrides for tests.
 * @param ai The AI binding; the Worker's by default.
 */
export const summarizeRoute = (deps?: RouteDeps, ai: () => AiLike = () => workerAi()) =>
  defineRoute(
    {
      auth: "any",
      name: "ai.summarize",
      permission: "ai:use",
      body: summarizeBody,
      maxBytes: 16_384,
      limit: { scope: "ai.summarize", limit: 10, windowSeconds: 60 },
    },
    async ({ body }) => ({
      summary: await runText(
        body.text,
        { system: "Summarize the user's text in three sentences or fewer." },
        { ai },
      ),
    }),
    deps,
  );
