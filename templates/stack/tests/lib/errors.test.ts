/**
 * @file errors.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description AppError envelope: status and copy per code, safe messages and log labels.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  AppError,
  ERROR_STATUS,
  errorLabel,
  GENERIC_ERROR_COPY,
  toErrorBody,
  userMessage,
} from "@/lib/errors";
import { english } from "../_helpers/i18n";

describe("AppError", () => {
  test("takes status and a default message key from its code; every code has English", () => {
    const err = new AppError("NOT_FOUND");
    expect(err.status).toBe(404);
    expect(err.message).toBe("errors.NOT_FOUND");
    expect(english()(err.message)).toBe("We could not find that.");
    for (const code of Object.keys(ERROR_STATUS))
      expect(english()(`errors.${code}`)).not.toBe(`errors.${code}`);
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
    expect(userMessage(new AppError("FORBIDDEN"))).toBe("errors.FORBIDDEN");
  });

  test("errorLabel logs name and code, never the message", () => {
    expect(errorLabel(new AppError("CONFLICT", "user@x.com exists"))).toBe("AppError CONFLICT");
    expect(errorLabel(Object.assign(new Error("x"), { code: 11000 }))).toBe("Error 11000");
    expect(errorLabel(new TypeError("x"))).toBe("TypeError");
    expect(errorLabel("boom")).toBe("error");
  });
});
