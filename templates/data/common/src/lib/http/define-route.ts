/**
 * @file define-route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Route handler wrapper: cross-site check, actor, permission, rate limit, capped body, no-store.
 * @whererun [SERVER]
 */

import type { z } from "zod";
import type { Actor } from "@/lib/auth/actor";
import { API_KEY_HEADER, getAuth } from "@/lib/auth/auth";
import { can, type Permission } from "@/lib/auth/permissions";
import { actorFrom } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { MAX_BODY_BYTES, parseJsonBody } from "@/lib/http/body";
import { clientIp } from "@/lib/http/client-ip";
import { refuseCrossSite } from "@/lib/http/cross-site";
import { createRateLimiter, type RateLimiter, type RateLimitRule } from "@/lib/http/rate-limit";
import { errorResponse, noStore } from "@/lib/http/respond";
import { getKv } from "@/lib/kv";

/**
 * Who may call: anyone, a signed-in user (cookie), an API key, or either.
 * Keys are for machines, so "user" refuses them and "key" refuses cookies.
 */
export type RouteAuth = "public" | "user" | "key" | "any";

/** A route's rules. */
export type RouteOptions<S extends z.ZodType | undefined> = {
  auth: RouteAuth;
  permission?: Permission;
  /** Counted per actor, or per client IP when nobody is signed in. */
  limit?: RateLimitRule;
  /** JSON body schema. Omit for routes without a body. */
  body?: S;
  maxBytes?: number;
};

/** What the handler gets. */
export type RouteContext<B> = {
  request: Request;
  actor: Actor | null;
  body: B;
  params: Record<string, string | string[]>;
};

/** What defineRoute talks to; the defaults are the app's. Injectable for tests. */
export type RouteDeps = {
  appUrl: string;
  actor: (request: Request) => Promise<Actor | null>;
  limiter: () => RateLimiter;
};

let limiter: RateLimiter | undefined;

const defaults: RouteDeps = {
  appUrl: env.APP_URL,
  actor: async (request) => actorFrom(request.headers, await getAuth()),
  limiter: () => {
    limiter ??= createRateLimiter({ kv: getKv() });
    return limiter;
  },
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const allowed = (mode: RouteAuth, actor: Actor | null): boolean => {
  if (mode === "public") return true;
  if (mode === "user") return actor?.kind === "user";
  if (mode === "key") return actor?.kind === "apiKey";
  return actor !== null;
};

/**
 * Build a route handler. Order: cross-site (unsafe methods without a key), actor (401),
 * permission (403), rate limit (429), body (415/413/400), handler. Errors go through
 * errorResponse and every response is no-store. A handler may return a Response or JSON.
 * @param options Auth mode, permission, limit and body schema.
 * @param handler The work.
 * @param deps Overrides for tests.
 */
export const defineRoute =
  <S extends z.ZodType | undefined = undefined>(
    options: RouteOptions<S>,
    handler: (
      context: RouteContext<S extends z.ZodType ? z.output<S> : undefined>,
    ) => Promise<Response | unknown>,
    deps: RouteDeps = defaults,
  ) =>
  async (
    request: Request,
    segment?: { params?: Promise<Record<string, string | string[]>> },
  ): Promise<Response> => {
    try {
      if (!SAFE_METHODS.has(request.method) && !request.headers.has(API_KEY_HEADER)) {
        const refused = refuseCrossSite(request, deps.appUrl);
        if (refused) return noStore(refused);
      }
      const actor = options.auth === "public" ? null : await deps.actor(request);
      if (!allowed(options.auth, actor)) throw new AppError("UNAUTHORIZED");
      if (options.permission && !can(actor, options.permission)) throw new AppError("FORBIDDEN");
      if (options.limit) {
        const over = await deps
          .limiter()
          .refuseOverLimit(options.limit, actor?.id ?? clientIp(request.headers));
        if (over) return noStore(over);
      }
      let body: unknown;
      if (options.body) {
        const parsed = await parseJsonBody(
          request,
          options.body,
          options.maxBytes ?? MAX_BODY_BYTES,
        );
        if (!parsed.ok) return noStore(parsed.response);
        body = parsed.data;
      }
      const params = (await segment?.params) ?? {};
      const result = await handler({ request, actor, body: body as never, params });
      return noStore(result instanceof Response ? result : Response.json(result));
    } catch (error) {
      return noStore(errorResponse(error));
    }
  };
