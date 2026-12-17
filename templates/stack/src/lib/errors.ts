/**
 * @file errors.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description AppError codes with their HTTP status and user copy: one envelope for UI, API and MCP.
 * @whererun [SHARED]
 */

/** Every error the app reports on purpose. Add a code with its status and copy. */
export type AppErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "CONFLICT"
  | "UNSUPPORTED_MEDIA"
  | "TOO_LARGE"
  | "RATE_LIMITED"
  | "UPSTREAM"
  | "UNAVAILABLE"
  | "NOT_CONFIGURED"
  | "INTERNAL";

/** Copy for anything that is not an AppError. Never show a raw error message. */
export const GENERIC_ERROR_COPY = "Something went wrong. Try again.";

/** HTTP status per code. */
export const ERROR_STATUS: Record<AppErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION: 400,
  CONFLICT: 409,
  UNSUPPORTED_MEDIA: 415,
  TOO_LARGE: 413,
  RATE_LIMITED: 429,
  UPSTREAM: 502,
  UNAVAILABLE: 503,
  NOT_CONFIGURED: 503,
  INTERNAL: 500,
};

/** Default user-facing copy per code. */
export const ERROR_COPY: Record<AppErrorCode, string> = {
  UNAUTHORIZED: "Your session ended. Sign in again.",
  FORBIDDEN: "You do not have access to that.",
  NOT_FOUND: "We could not find that.",
  VALIDATION: "Check the highlighted fields and try again.",
  CONFLICT: "That changed while you were editing. Reload and try again.",
  UNSUPPORTED_MEDIA: "Send the request as JSON.",
  TOO_LARGE: "That request is too large.",
  RATE_LIMITED: "Too many requests. Wait a moment and try again.",
  UPSTREAM: "A service we depend on did not answer. Try again in a moment.",
  UNAVAILABLE: "This is unavailable right now. Try again in a moment.",
  NOT_CONFIGURED: "This feature is not set up on this server.",
  INTERNAL: GENERIC_ERROR_COPY,
};

/** An error that is safe to show: its message is user copy, never internals. */
export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;
  /** Per-field messages for VALIDATION, keyed by dotted path. */
  readonly fields?: Record<string, string>;

  /**
   * @param code What went wrong.
   * @param message User copy. Defaults to ERROR_COPY[code].
   * @param fields Per-field messages, for forms.
   */
  constructor(code: AppErrorCode, message?: string, fields?: Record<string, string>) {
    super(message ?? ERROR_COPY[code]);
    this.name = "AppError";
    this.code = code;
    this.status = ERROR_STATUS[code];
    this.fields = fields;
  }
}

/** The JSON body every API, action and MCP tool error uses. */
export type ErrorBody = {
  error: { code: AppErrorCode; message: string; fields?: Record<string, string> };
};

/**
 * Turn anything thrown into the error envelope. Non-AppErrors become INTERNAL with generic copy.
 * @param err Anything caught.
 */
export const toErrorBody = (err: unknown): ErrorBody => {
  if (!(err instanceof AppError))
    return { error: { code: "INTERNAL", message: GENERIC_ERROR_COPY } };
  return {
    error: {
      code: err.code,
      message: err.message,
      ...(err.fields ? { fields: err.fields } : {}),
    },
  };
};

/**
 * Copy safe to show a user.
 * @param err Anything caught.
 * @param fallback Copy for non-AppErrors.
 */
export const userMessage = (err: unknown, fallback: string = GENERIC_ERROR_COPY): string =>
  err instanceof AppError ? err.message : fallback;

/**
 * A log label with the error's name and code, never its message (messages can hold PII).
 * @param err Anything caught.
 */
export const errorLabel = (err: unknown): string => {
  if (!(err instanceof Error)) return "error";
  const code = (err as { code?: unknown }).code;
  return typeof code === "string" || typeof code === "number" ? `${err.name} ${code}` : err.name;
};
