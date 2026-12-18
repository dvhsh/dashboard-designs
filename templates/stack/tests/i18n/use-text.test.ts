/**
 * @file use-text.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Text from the server: a key is translated, values ride along as a query, and
 *   anything else shows as it came.
 * @whererun [SERVER]
 */

import { createTranslator } from "next-intl";
import { describe, expect, test } from "vitest";
import { ENGLISH } from "@/i18n/english";
import { keyWith } from "@/i18n/key-with";
import { textOf } from "@/i18n/use-text";

const text = textOf(createTranslator({ locale: "en", messages: ENGLISH }) as never);

describe("textOf", () => {
  test("translates a key, and a key with values in a query", () => {
    expect(text("errors.NOT_FOUND")).toBe("We could not find that.");
    expect(text("feedback.deleted?name=Report")).toBe("Report deleted");
  });

  test("passes anything that is not a key through", () => {
    expect(text("Passkey ceremony failed")).toBe("Passkey ceremony failed");
    expect(text(undefined)).toBe("");
  });

  test("keyWith escapes values, so & # ? and = survive the trip", () => {
    expect(text(keyWith("feedback.deleted", { name: "Q&A #2 ?x=y" }))).toBe("Q&A #2 ?x=y deleted");
    expect(keyWith("errors.fieldShort", { min: 8 })).toBe("errors.fieldShort?min=8");
  });
});
