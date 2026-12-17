/**
 * @file avatar-group.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description AvatarGroup: every name is reachable without hover, and focus fans the group out.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { AvatarGroup } from "@/components/shared/motion/avatar-group";
import { act, render, stubMedia } from "../../../_helpers/render";

const PEOPLE = [{ name: "Ada Lovelace" }, { name: "Alan Turing" }, { name: "Grace Hopper" }];

describe("AvatarGroup", () => {
  test("names are reachable by keyboard; focus fans out", () => {
    stubMedia();
    const view = render(<AvatarGroup people={PEOPLE} />);
    const items = [...view.container.querySelectorAll<HTMLElement>("[data-avatar]")];
    expect(items.map((i) => i.getAttribute("aria-label"))).toEqual(PEOPLE.map((p) => p.name));
    expect(items.every((i) => i.tabIndex === 0)).toBe(true);
    const group = view.container.querySelector<HTMLElement>("[data-avatar-group]");
    expect(group?.dataset.open).toBe("false");
    act(() => items[0]?.focus());
    expect(group?.dataset.open).toBe("true");
  });

  test("initials stand in for a missing picture", () => {
    stubMedia();
    const view = render(<AvatarGroup people={[{ name: "Ada Lovelace" }]} />);
    expect(view.container.textContent).toBe("AL");
  });
});
