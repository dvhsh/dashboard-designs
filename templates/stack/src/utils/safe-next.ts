/**
 * @file safe-next.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Open-redirect guard for ?next= and other post-sign-in targets.
 * @whererun [SHARED]
 */

const BASE = "http://x.invalid";

/**
 * A same-origin path to send the user to, or "/".
 * Rejects absolute URLs, protocol-relative `//host`, backslash tricks and control characters.
 * @param next Untrusted target, usually a search param.
 * @returns Path, query and hash on this origin.
 */
export const safeNext = (next: string | null | undefined): string => {
  if (!next?.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  // biome-ignore lint/suspicious/noControlCharactersInRegex: rejecting control characters is the point
  if (/[\u0000-\u001f\u007f]/.test(next)) return "/";
  const url = URL.parse(next, BASE);
  if (url?.origin !== BASE) return "/";
  const path = url.pathname + url.search + url.hash;
  // Dot segments can collapse "/.//host" into "//host": check the normalised result too.
  return path.startsWith("//") || path.startsWith("/\\") ? "/" : path;
};
