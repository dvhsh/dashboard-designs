/**
 * @file env.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description .env.example lists every env key the app reads, each with a comment and a safe value.
 * @whererun [SERVER]
 */

import fs from "node:fs";
import path from "node:path";
import { read, sourceFiles, stripComments, type Violation } from "./files";

const RUNTIME_KEYS = new Set(["NODE_ENV"]);
const SECRET_KEY = /SECRET|TOKEN|PASSWORD|PRIVATE|(?:^|_)KEY$/;

/** Keys declared in the zod object of src/lib/env.ts. */
function schemaKeys(root: string): string[] {
  const file = path.join(root, "src/lib/env.ts");
  if (!fs.existsSync(file)) return [];
  const code = stripComments(fs.readFileSync(file, "utf8"));
  const body = /z\.object\(\{([\s\S]*?)\}\s*\)/.exec(code)?.[1] ?? "";
  return [...body.matchAll(/^\s*([A-Z][A-Z0-9_]*)\s*:/gm)].map(
    (m) => m[1] as string,
  );
}

/**
 * Compare the env schema and `NEXT_PUBLIC_*` reads against .env.example.
 * @param root Project root.
 */
export function checkEnvExample(root: string): Violation[] {
  const wanted = new Set([
    ...schemaKeys(root),
    ...sourceFiles(root).flatMap((f) =>
      [...read(root, f).matchAll(/\bNEXT_PUBLIC_[A-Z0-9_]+/g)].map((m) => m[0]),
    ),
  ]);
  for (const k of RUNTIME_KEYS) wanted.delete(k);

  const examplePath = path.join(root, ".env.example");
  if (!fs.existsSync(examplePath))
    return wanted.size === 0
      ? []
      : [
          {
            rule: "env-example",
            path: ".env.example",
            message: ".env.example is missing",
          },
        ];

  const lines = fs.readFileSync(examplePath, "utf8").split("\n");
  const entries = new Map<string, { value: string; commented: boolean }>();
  lines.forEach((line, i) => {
    const m = /^([A-Z][A-Z0-9_]*)=(.*)$/.exec(line.trim());
    if (!m) return;
    const above =
      lines
        .slice(0, i)
        .reverse()
        .find((l) => l.trim() !== "") ?? "";
    entries.set(m[1] as string, {
      value: (m[2] as string).trim(),
      commented: above.trim().startsWith("#"),
    });
  });

  const v = (message: string): Violation => ({
    rule: "env-example",
    path: ".env.example",
    message,
  });
  return [...wanted].sort().flatMap((key): Violation[] => {
    const entry = entries.get(key);
    if (!entry)
      return [v(`${key} is read by the app but missing from .env.example`)];
    if (!entry.commented)
      return [v(`${key} needs a comment line above it saying what it is`)];
    if (
      SECRET_KEY.test(key) &&
      entry.value !== "" &&
      !entry.value.includes("change-me")
    )
      return [
        v(
          `${key} looks like a real secret: leave it empty or use a change-me placeholder`,
        ),
      ];
    return [];
  });
}
