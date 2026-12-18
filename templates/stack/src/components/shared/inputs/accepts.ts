/**
 * @file accepts.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Whether a file matches an `accept` list the way the browser's picker reads it: extensions, `type/*` and exact MIME types.
 * @whererun [SHARED]
 */

/**
 * True when `file` matches `accept`, or when there is no `accept`.
 * @param file The chosen file.
 * @param accept The input's `accept`, e.g. `image/*,.pdf`.
 */
export const accepts = (file: File, accept: string | undefined): boolean => {
  if (!accept?.trim()) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean)
    .some((a) =>
      a.startsWith(".")
        ? name.endsWith(a)
        : a.endsWith("/*")
          ? type.startsWith(a.slice(0, -1))
          : type === a,
    );
};
