/**
 * @file errors.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description AppError envelope: status and copy per code, safe messages and log labels.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { AppError, errorLabel, GENERIC_ERROR_COPY, toErrorBody, userMessage } from "@/lib/errors";

describe("AppError", () => {
  test("takes status and default copy from its code", () => {
    const err = new AppError("NOT_FOUND");
    expect(err.status).toBe(404);
    expect(err.message).toBe("We could not find that.");
  });

  test("envelope keeps code, message and fields", () => {
    expect(toErrorBody(new AppError("VALIDATION", "Bad", { name: "Required" }))).toEqual({
      error: { code: "VALIDATION", message: "Bad", fields: { name: "Required" } },
    });
  });

  test("anything else becomes INTERNAL with generic copy, never its message", () => {
    expect(toErrorBody(new Error("db password=hunter2"))).toEqual({
      error: { code: "INTERNAL", message: GENERIC_ERROR_COPY },
    });
    expect(userMessage(new Error("secret"))).toBe(GENERIC_ERROR_COPY);
    expect(userMessage(new AppError("FORBIDDEN"))).toBe("You do not have access to that.");
  });

  test("errorLabel logs name and code, never the message", () => {
    expect(errorLabel(new AppError("CONFLICT", "user@x.com exists"))).toBe("AppError CONFLICT");
    expect(errorLabel(Object.assign(new Error("x"), { code: 11000 }))).toBe("Error 11000");
    expect(errorLabel(new TypeError("x"))).toBe("TypeError");
    expect(errorLabel("boom")).toBe("error");
  });
});
