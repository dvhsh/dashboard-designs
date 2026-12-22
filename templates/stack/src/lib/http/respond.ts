/**
 * @file respond.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description JSON responses in the AppError envelope, plus no-store and header helpers.
 * @whererun [SERVER]
 */

import { AppError, type AppErrorCode, toErrorBody } from "@/lib/errors";

/**
 * A JSON error response with the code's status.
 * @param code Error code.
 * @param message User copy; defaults to the code's copy.
 * @param fields Per-field messages.
 */
export const jsonError = (
  code: AppErrorCode,
  message?: string,
  fields?: Record<string, string>,
): Response => errorResponse(new AppError(code, message, fields));

/**
 * The response for anything thrown: AppErrors keep their code, the rest become INTERNAL.
 * @param err Anything caught.
 */
export const errorResponse = (err: unknown): Response =>
  Response.json(toErrorBody(err), {
    status: err instanceof AppError ? err.status : 500,
  });

/**
 * Copy a response with extra headers.
 * @param response Response to extend.
 * @param headers Headers to set.
 */
export const withHeaders = (response: Response, headers: Record<string, string>): Response => {
  const next = new Response(response.body, response);
  for (const [name, value] of Object.entries(headers)) next.headers.set(name, value);
  return next;
};

/**
 * Mark a response as never cacheable (auth, per-user and mutation responses). A `no-transform`
 * already on it stays: an event stream needs it so proxies do not compress and buffer frames.
 * @param response Response to mark.
 */
export const noStore = (response: Response): Response =>
  withHeaders(response, {
    "Cache-Control": /\bno-transform\b/i.test(response.headers.get("Cache-Control") ?? "")
      ? "no-store, no-transform"
      : "no-store",
  });
