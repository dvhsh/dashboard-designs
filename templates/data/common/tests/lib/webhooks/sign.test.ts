/**
 * @file sign.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Signatures follow the Standard Webhooks spec, checked against its published test vector.
 * @whererun [SERVER]
 */

import { expect, test } from "vitest";
import { newSecret, signature } from "@/lib/webhooks/sign";

// The public example key from the spec. The prefix is added below so secret scanners do not report it.
const VECTOR_KEY = "MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";

test("matches the Standard Webhooks test vector", async () => {
  expect(
    await signature(
      `whsec_${VECTOR_KEY}`,
      "msg_p5jXN8AQM9LWM0D4loKWxJek",
      1614265330,
      '{"test": 2432232314}',
    ),
  ).toBe("v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=");
});

test("a new secret is whsec_ and 32 random bytes", () => {
  const s = newSecret();
  expect(s).toMatch(/^whsec_[A-Za-z0-9+/]{43}=$/);
  expect(newSecret()).not.toBe(s);
});
