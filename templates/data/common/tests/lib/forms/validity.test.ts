/**
 * @file validity.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description fieldMessage: each constraint-validation flag gives its message key.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { fieldMessage } from "@/lib/forms/validity";

const state = (flags: Partial<ValidityState>): ValidityState =>
  ({ valid: Object.keys(flags).length === 0, ...flags }) as ValidityState;
const input = (type = "text", minLength = -1, maxLength = -1) => ({ type, minLength, maxLength });

describe("fieldMessage", () => {
  test.each([
    [{ valueMissing: true }, input(), "errors.fieldRequired"],
    [{ typeMismatch: true }, input("email"), "errors.fieldEmail"],
    [{ typeMismatch: true }, input("url"), "errors.fieldFormat"],
    [{ tooShort: true }, input("password", 8), "errors.fieldShort?min=8"],
    [{ tooLong: true }, input("text", -1, 100), "errors.fieldLong?max=100"],
    [{ patternMismatch: true }, input(), "errors.fieldFormat"],
    [{ valueMissing: true, typeMismatch: true }, input("email"), "errors.fieldRequired"],
  ])("%o on %o gives %s", (flags, field, key) => {
    expect(fieldMessage(state(flags), field)).toBe(key);
  });

  test("valid gives nothing", () => {
    expect(fieldMessage(state({}), input())).toBeUndefined();
  });
});
