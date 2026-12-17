/**
 * @file memory.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The memory mailer records messages in order, or fails every send when told to.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { memoryMailer } from "@/lib/mail/memory";

const message = { to: "a@x.dev", subject: "Hi", html: "<p>Hi</p>", text: "Hi" };

describe("memoryMailer", () => {
  test("records each message and returns distinct ids", async () => {
    const mailer = memoryMailer();
    const a = await mailer.send(message);
    const b = await mailer.send({ ...message, to: "b@x.dev" });
    expect(a.id).not.toBe(b.id);
    expect(mailer.sent.map((m) => m.to)).toEqual(["a@x.dev", "b@x.dev"]);
  });

  test("a failing mailer throws and records nothing", async () => {
    const mailer = memoryMailer(new Error("down"));
    await expect(mailer.send(message)).rejects.toThrow("down");
    expect(mailer.sent).toEqual([]);
  });
});
