/**
 * @file streaming.test.ts
 * @author David Heffler (@dvhsh)
 * @created 2026-12-17
 * @description Tests the stream-home check: EventSource, body readers and event-stream responses
 *   live only in src/lib/streaming.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { checkStreamHome } from "../../templates/stack/tests/architecture/rules/streaming";
import { project } from "../_helpers/project";

const paths = (vs: { path: string }[]) => vs.map((v) => v.path).sort();

describe("stream-home rule", () => {
  test("the kit itself, its callers and mentions in comments pass", () => {
    const root = project({
      "src/lib/streaming/use-event-stream.ts":
        "const es = new EventSource(url);",
      "src/lib/streaming/read-event-stream.ts":
        "const r = res.body.getReader();",
      "src/lib/streaming/sse-response.ts":
        'const h = { "content-type": "text/event-stream" };',
      "src/app/api/x/stream/route.ts":
        "// pipes text/event-stream via new EventSource( in the browser\nexport const GET = (req) => sseResponse(req, () => () => {});",
      "src/app/a.tsx": "const { status } = useEventStream({ url });",
    });
    expect(checkStreamHome(root)).toEqual([]);
  });

  test("stream code outside the kit fails", () => {
    const root = project({
      "src/components/shared/feed.tsx":
        "useEffect(() => { const es = new EventSource('/s'); }, []);",
      "src/app/win.tsx": "const es = new window.EventSource('/s');",
      "src/app/glob.tsx": "const es = new globalThis.EventSource('/s');",
      "src/app/chat.tsx":
        '"use client";\nconst reader = res.body?.getReader();',
      "src/lib/http/body.ts": "const reader = req.body.getReader();",
      "src/app/api/s/route.ts":
        'export const GET = () => new Response(body, { headers: { "content-type": "text/event-stream" } });',
    });
    const found = checkStreamHome(root);
    expect(paths(found)).toEqual([
      "src/app/api/s/route.ts",
      "src/app/chat.tsx",
      "src/app/glob.tsx",
      "src/app/win.tsx",
      "src/components/shared/feed.tsx",
    ]);
    expect(found.every((v) => v.rule === "stream-home")).toBe(true);
  });
});
