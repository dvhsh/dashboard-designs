/**
 * @file scrub-secrets.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Masks credentials in free text: auth scheme values, secret JSON fields, secret parameters and email addresses (except `git@` remotes).
 * @whererun [SHARED]
 */

import { REDACT_CENSOR, SECRET_FIELD_NAMES, SECRET_PARAM_EXTRAS } from "@/constants/observability";

const FIELDS = SECRET_FIELD_NAMES.join("|");
const PARAMS = [...SECRET_FIELD_NAMES, ...SECRET_PARAM_EXTRAS].join("|");

/**
 * Scheme plus credential: 8+ characters holding a digit or symbol, a lower-to-upper change, or
 * 20+ characters, so prose like "Basic auth failed" survives. Lookaheads are bounded (512) so
 * backtracking per match is capped.
 */
const AUTH_SCHEME =
  /\b(Bearer|Basic|Token|Digest|bearer|basic|token|digest|BEARER|BASIC|TOKEN|DIGEST)\s+(?=[A-Za-z0-9._~+/=-]{20}|[A-Za-z]{0,511}[0-9._~+/=-]|[A-Za-z]{0,510}[a-z][A-Z])[A-Za-z0-9._~+/=-]{8,512}[A-Za-z0-9._~+/=-]*/g;
/** `"name": "value"` in JSON text, escaped quotes included. */
const JSON_FIELD = new RegExp(`("(?:${FIELDS})"\\s*:\\s*)"(?:[^"\\\\]|\\\\.)*"`, "gi");
/** `name=value` after the start, `?`, `&`, `#` or their URL-encoded forms. */
const PARAM = new RegExp(
  `(^|[?&#]|%3F|%26|%23)((?:${PARAMS})(?:=|%3D))(?:(?!%26|%23)[^&#\\s"'])+`,
  "gi",
);

/** `name=value` in a line (stack traces, logs): only the strict names, at the start or after a space, `,;([{` or a quote. */
const INLINE = new RegExp(`(^|[\\s,;(\\[{"'])((?:${FIELDS})=)[^\\s&#,;)\\[\\]{}"']+`, "gi");
/**
 * An email address: browser text and error messages can carry them. Bounded parts keep it linear.
 * `git@host` (SSH remotes in stack traces) names no person and is kept; see {@link maskEmail}.
 */
const EMAIL = /[A-Za-z0-9._%+-]{1,64}@(?:[A-Za-z0-9-]{1,63}\.){1,8}[A-Za-z]{2,24}\b/g;

/** Characters that could continue a local part before the match (the pattern is ASCII only). `/` and `:` are absent so `ssh://git@host` is kept. */
const LOCAL_BEFORE = /[\p{L}\p{N}._%+~!'*=?^`{|}#$&-]/u;

/**
 * Mask an address unless its local part is exactly `git`: the match starts with `git@` and is not
 * the tail of a longer local part (`joségit@`, `ana~git@`).
 */
const maskEmail = (match: string, offset: number, text: string): string => {
  const before = text.slice(0, offset).at(-1) ?? "";
  return match.startsWith("git@") && !LOCAL_BEFORE.test(before) ? match : REDACT_CENSOR;
};

/**
 * `text` with credentials, secret JSON values and secret parameters masked. Names are kept.
 * @param text Any log or error text.
 */
export const scrubSecrets = (text: string): string =>
  text
    .replace(AUTH_SCHEME, `$1 ${REDACT_CENSOR}`)
    .replace(JSON_FIELD, `$1"${REDACT_CENSOR}"`)
    .replace(PARAM, `$1$2${REDACT_CENSOR}`)
    .replace(INLINE, `$1$2${REDACT_CENSOR}`)
    .replace(EMAIL, maskEmail);

/**
 * A path or URL without its query string and fragment.
 * @param path Request path or URL.
 */
export const stripQuery = (path: string): string => {
  const cut = path.search(/[?#]/);
  return cut === -1 ? path : path.slice(0, cut);
};
