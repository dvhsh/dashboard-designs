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
/** Message key of the copy shown for an unexpected error. */
export const GENERIC_ERROR_COPY = "errors.INTERNAL";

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

/**
 * An error that is safe to show. Its message is a message key (`errors.NOT_FOUND`,
 * `account.errors.emailTaken`), never internals; whatever shows it translates the key, and an
 * API client reads `code`. English for every code is in messages/en/errors.json.
 */
export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;
  /** Per-field messages for VALIDATION, keyed by dotted path. */
  readonly fields?: Record<string, string>;

  /**
   * @param code What went wrong.
   * @param message Message key of the copy. Defaults to `errors.<code>`.
   * @param fields Per-field message keys, for forms.
   */
  constructor(code: AppErrorCode, message?: string, fields?: Record<string, string>) {
    super(message ?? `errors.${code}`);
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
