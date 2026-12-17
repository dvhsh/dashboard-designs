/**
 * @file ai.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Workers AI helper and summarize route: prompt cap, binding call, permission.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { MAX_PROMPT_BYTES, TEXT_MODEL } from "@/constants/ai";
import { type AiLike, runText, summarizeRoute, workerAi } from "@/lib/ai";
import type { Actor } from "@/lib/auth/actor";
import type { RouteDeps } from "@/lib/http/define-route";
import { createRateLimiter } from "@/lib/http/rate-limit";
import { memoryKv } from "@/lib/kv";

const APP = "http://localhost:3000";

const fakeAi = (response = "short") => {
  const run = vi.fn(async () => ({ response }));
  return { ai: { run } as AiLike, run };
};

const deps = (actor: Actor | null): RouteDeps => {
  const limiter = createRateLimiter({ kv: memoryKv() });
  return {
    appUrl: APP,
    actor: async () => actor,
    limiter: () => limiter,
    report: () => {},
    metrics: { recordRequest: () => {} },
  };
};

const post = (body: unknown) =>
  new Request(`${APP}/api/ai/summarize`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", origin: APP, "sec-fetch-site": "same-origin" },
  });

describe("runText", () => {
  test("sends system and user messages to the text model", async () => {
    const { ai, run } = fakeAi("x");
    expect(await runText("hi", { system: "be brief", maxTokens: 50 }, { ai: () => ai })).toBe("x");
    expect(run).toHaveBeenCalledWith(TEXT_MODEL, {
      messages: [
        { role: "system", content: "be brief" },
        { role: "user", content: "hi" },
      ],
      max_tokens: 50,
    });
  });

  test("a prompt over 8 KiB is VALIDATION and never reaches the model", async () => {
    const { ai, run } = fakeAi();
    await expect(
      runText("a".repeat(MAX_PROMPT_BYTES + 1), {}, { ai: () => ai }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    expect(run).not.toHaveBeenCalled();
  });

  test("a reply without text is UNAVAILABLE", async () => {
    const ai = { run: async () => ({}) } as unknown as AiLike;
    await expect(runText("hi", {}, { ai: () => ai })).rejects.toMatchObject({
      code: "UNAVAILABLE",
    });
  });
});

describe("summarizeRoute", () => {
  const user: Actor = { kind: "user", id: "u1", role: "user" };

  test("a signed-in user gets a summary", async () => {
    const { ai } = fakeAi("tl;dr");
    const res = await summarizeRoute(deps(user), () => ai)(post({ text: "long text" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ summary: "tl;dr" });
  });

  test("nobody signed in is 401; a key without ai:use is 403", async () => {
    const { ai } = fakeAi();
    expect((await summarizeRoute(deps(null), () => ai)(post({ text: "x" }))).status).toBe(401);
    const key: Actor = { kind: "apiKey", id: "k", userId: "u1", role: "user", permissions: {} };
    expect((await summarizeRoute(deps(key), () => ai)(post({ text: "x" }))).status).toBe(403);
  });

  test("an empty text is 400", async () => {
    const { ai } = fakeAi();
    expect((await summarizeRoute(deps(user), () => ai)(post({ text: "" }))).status).toBe(400);
  });

  test("no AI binding (or no Worker context) is 503, not 500", async () => {
    const res = await summarizeRoute(deps(user))(post({ text: "x" }));
    expect(res.status).toBe(503);
    expect(() => workerAi(() => ({}) as CloudflareEnv)).toThrow(
      expect.objectContaining({ code: "UNAVAILABLE" }),
    );
  });
});
