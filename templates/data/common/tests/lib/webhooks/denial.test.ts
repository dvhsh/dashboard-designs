/**
 * @file denial.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The webhooks page names the real reason it shows nothing: no workspace chosen is not the same as the wrong role.
 * @whererun [SERVER]
 */
import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { denialKey } from "@/lib/webhooks/denial";

describe("denialKey", () => {
  it("asks for a workspace when none is active", () => {
    expect(denialKey(new AppError("FORBIDDEN", "workspaces.errors.noWorkspace"))).toBe(
      "workspaces.errors.noWorkspace",
    );
  });

  it("names the role rule when the member may not manage webhooks", () => {
    expect(denialKey(new AppError("FORBIDDEN"))).toBe("webhooks.errors.role");
  });
});
