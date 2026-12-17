/**
 * @file define-route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Route handler wrapper: cross-site check, actor, permission, rate limit, capped body, no-store.
 * @whererun [SERVER]
 */

import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { TOTP_REQUIRED } from "@/constants/auth";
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
import { errorResponse, noStore, withHeaders } from "@/lib/http/respond";
import { getKv } from "@/lib/kv-store";
import { logger } from "@/lib/observability/logger";
import { metrics } from "@/lib/observability/metrics";
import { reportError } from "@/lib/observability/report-error";
import { newRequestId, REQUEST_ID_HEADER } from "@/lib/observability/request-id";
import type { Metrics } from "@/lib/observability/types";

/**
 * Who may call: anyone, a signed-in user (cookie), an API key, or either.
 * Keys are for machines, so "user" refuses them and "key" refuses cookies.
 */
export type RouteAuth = "public" | "user" | "key" | "any";

/** A route's rules. */
export type RouteOptions<S extends z.ZodType | undefined> = {
  auth: RouteAuth;
  /** Metrics and error label, e.g. "projects.list". Never the raw path: ids would explode it. */
  name?: string;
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
  /** Echoed in the x-request-id response header. */
  requestId: string;
  /** A child logger bound to the request id and route name. */
  log: typeof logger;
};

/** What defineRoute talks to; the defaults are the app's. Injectable for tests. */
export type RouteDeps = {
  appUrl: string;
  actor: (request: Request) => Promise<Actor | null>;
  limiter: () => RateLimiter;
  /** Error sink for unexpected throws. Defaults to reportError. */
  report?: typeof reportError;
  /** Request metrics. Defaults to the process registry. */
  metrics?: Pick<Metrics, "recordRequest">;
  /** Reuse a safe inbound request id. Defaults to TRUST_REQUEST_ID. */
  trustRequestId?: boolean;
  /** Clock in milliseconds, for the metrics sink report throttle. Defaults to Date.now. */
  now?: () => number;
};

/** A broken metrics sink is reported at most this often, per sink. */
const SINK_REPORT_MS = 60_000;
const sinkReportedAt = new WeakMap<object, number>();

let limiter: RateLimiter | undefined;

const defaults: RouteDeps = {
  appUrl: env.APP_URL,
  actor: async (request) => actorFrom(request.headers, await getAuth()),
  limiter: () => {
    limiter ??= createRateLimiter({
      kv: getKv(),
      onError: (error, rule) =>
        reportError("warn", error, { kind: "rateLimit", scope: rule.scope }),
    });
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
 * errorResponse and every response is no-store and carries x-request-id. Throws other than
 * AppError are reported with the request id. Every request is counted under `name`.
 * A handler may return a Response or JSON.
 * @param options Auth mode, permission, limit and body schema.
 * @param handler The work.
 * @param deps Overrides for tests.
 */
export const defineRoute = <S extends z.ZodType | undefined = undefined>(
  options: RouteOptions<S>,
  handler: (
    context: RouteContext<S extends z.ZodType ? z.output<S> : undefined>,
  ) => Promise<Response | unknown>,
  deps: RouteDeps = defaults,
) => {
  const run = async (
    request: Request,
    segment: { params?: Promise<Record<string, string | string[]>> } | undefined,
    requestId: string,
    route: string,
  ): Promise<Response> => {
    if (!SAFE_METHODS.has(request.method) && !request.headers.has(API_KEY_HEADER)) {
      const refused = refuseCrossSite(request, deps.appUrl);
      if (refused) return refused;
    }
    const actor = options.auth === "public" ? null : await deps.actor(request);
    if (!allowed(options.auth, actor)) throw new AppError("UNAUTHORIZED");
    if (actor?.kind === "user" && actor.needsTotp) throw new AppError("FORBIDDEN", TOTP_REQUIRED);
    if (options.permission && !can(actor, options.permission)) throw new AppError("FORBIDDEN");
    if (options.limit) {
      const over = await deps
        .limiter()
        .refuseOverLimit(options.limit, actor?.id ?? clientIp(request.headers));
      if (over) return over;
    }
    let body: unknown;
    if (options.body) {
      const parsed = await parseJsonBody(request, options.body, options.maxBytes ?? MAX_BODY_BYTES);
      if (!parsed.ok) return parsed.response;
      body = parsed.data;
    }
    const params = (await segment?.params) ?? {};
    const log = logger.child({ requestId, route });
    const result = await handler({ request, actor, body: body as never, params, requestId, log });
    return result instanceof Response ? result : Response.json(result);
  };
  return async (
    request: Request,
    segment?: { params?: Promise<Record<string, string | string[]>> },
  ): Promise<Response> => {
    const started = performance.now();
    const requestId = newRequestId(request.headers, deps.trustRequestId ?? env.TRUST_REQUEST_ID);
    const route = options.name ?? "unnamed";
    const response = await run(request, segment, requestId, route).catch((error: unknown) => {
      // redirect() and notFound() are control flow: Next must see them.
      unstable_rethrow(error);
      if (!(error instanceof AppError))
        (deps.report ?? reportError)("error", error, { requestId, route, method: request.method });
      return errorResponse(error);
    });
    try {
      (deps.metrics ?? metrics).recordRequest(
        route,
        request.method,
        response.status,
        (performance.now() - started) / 1000,
      );
    } catch (error) {
      // A broken metrics sink must not cost the caller the response. Say so, once a minute at most.
      const sink = deps.metrics ?? metrics;
      const now = (deps.now ?? Date.now)();
      const last = sinkReportedAt.get(sink);
      if (last === undefined || now - last >= SINK_REPORT_MS) {
        sinkReportedAt.set(sink, now);
        (deps.report ?? reportError)("warn", error, { kind: "metricsSink", route });
      }
    }
    return withHeaders(noStore(response), { [REQUEST_ID_HEADER]: requestId });
  };
};
