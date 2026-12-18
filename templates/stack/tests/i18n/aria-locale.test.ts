/**
 * @file aria-locale.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description React Aria gets a real locale: the pseudo-locale reads as English.
 * @whererun [SERVER]
 */

import { expect, test } from "vitest";
import { ariaLocale } from "@/i18n/aria-locale";

test("pseudo-locale maps to en, others pass through", () => {
  expect(ariaLocale("en-XA")).toBe("en");
  expect(ariaLocale("de")).toBe("de");
});
