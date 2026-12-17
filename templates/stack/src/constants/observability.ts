/**
 * @file observability.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Redaction rules for logs and error reports: pino paths, keys censored at any depth, secret names scrubbed from text.
 * @whererun [SHARED]
 */

/** Written in place of every redacted value. */
export const REDACT_CENSOR = "[Redacted]";

/**
 * pino `redact.paths`. `*.x` matches one level down only, so top-level names are listed too;
 * deeper nesting is covered by {@link REDACT_KEYS} in the logger's formatter.
 */
export const REDACT_PATHS: string[] = [
  "authorization",
  "*.authorization",
  "headers.authorization",
  "headers.cookie",
  'headers["set-cookie"]',
  'headers["x-api-key"]',
  "cookie",
  "password",
  "*.password",
  "token",
  "*.token",
  "accessToken",
  "*.accessToken",
  "refreshToken",
  "*.refreshToken",
  "secret",
  "*.secret",
  "apiKey",
  "*.apiKey",
  "api_key",
  "*.api_key",
  "jwt",
  "*.jwt",
  "*.key",
  "email",
  "*.email",
];

/**
 * Key names censored at any depth, compared lower-cased with `-` and `_` removed, so
 * `api_key`, `apiKey` and `API-KEY` all match `apikey`.
 */
export const REDACT_KEYS: ReadonlySet<string> = new Set([
  "authorization",
  "proxyauthorization",
  "cookie",
  "setcookie",
  "password",
  "passwd",
  "token",
  "accesstoken",
  "refreshtoken",
  "idtoken",
  "sessiontoken",
  "secret",
  "clientsecret",
  "apikey",
  "xapikey",
  "jwt",
  "key",
  "email",
  "privatekey",
  "xauthtoken",
  "auth",
  "credentials",
  "credential",
  "sessionid",
  "signature",
]);

/** Field and parameter names whose values are scrubbed out of free text. Case-insensitive. */
export const SECRET_FIELD_NAMES: readonly string[] = [
  "password",
  "client_secret",
  "clientsecret",
  "id_token",
  "access_token",
  "accesstoken",
  "refresh_token",
  "refreshtoken",
  "token",
  "secret",
  "apikey",
  "api_key",
  "auth",
  "authorization",
  "signature",
  "credentials",
  "private_key",
];

/** Extra query and form parameter names scrubbed (too broad as JSON keys). */
export const SECRET_PARAM_EXTRAS: readonly string[] = ["key", "code", "sig"];
