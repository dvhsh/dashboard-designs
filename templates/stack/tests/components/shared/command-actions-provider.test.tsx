/**
 * @file command-actions-provider.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests page actions: they register while mounted, leave on unmount, never
 *   duplicate, run the latest callback, and run from their shortcut.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import {
  type CommandAction,
  CommandActionsProvider,
  useCommandAction,
  useCommandActions,
} from "@/components/shared/command-actions-provider";
import { render } from "../../_helpers/render";

vi.mock("@/constants/shortcuts", () => ({
  SHORTCUTS: [{ id: "go", keys: ["Alt", "G"], label: "Go", group: "G", scope: "global" }],
}));

let seen: CommandAction[] = [];
const Reader = () => {
  seen = useCommandActions();
  return null;
};
const Action = (props: CommandAction) => {
  useCommandAction(props);
  return null;
};

afterEach(() => {
  seen = [];
  document.body.innerHTML = "";
});

describe("command actions", () => {
  test("registers while mounted and unregisters on unmount", () => {
    const r = render(
      <CommandActionsProvider>
        <Action id="a" label="A" run={() => {}} />
        <Reader />
      </CommandActionsProvider>,
    );
    expect(seen.map((a) => a.id)).toEqual(["a"]);
    r.rerender(
      <CommandActionsProvider>
        <Reader />
      </CommandActionsProvider>,
    );
    expect(seen).toEqual([]);
  });

  test("same id registered twice shows once (last wins)", () => {
    render(
      <CommandActionsProvider>
        <Action id="a" label="First" run={() => {}} />
        <Action id="a" label="Second" run={() => {}} />
        <Reader />
      </CommandActionsProvider>,
    );
    expect(seen.map((a) => a.label)).toEqual(["Second"]);
  });

  test("latest run is called", () => {
    const first = vi.fn();
    const second = vi.fn();
    const tree = (run: () => void) => (
      <CommandActionsProvider>
        <Action id="a" label="A" run={run} />
        <Reader />
      </CommandActionsProvider>
    );
    const r = render(tree(first));
    r.rerender(tree(second));
    seen[0]?.run();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  test("shortcut runs the action", () => {
    const run = vi.fn();
    render(
      <CommandActionsProvider>
        <Action id="a" label="A" run={run} shortcut="go" />
      </CommandActionsProvider>,
    );
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "g", altKey: true, cancelable: true }),
    );
    expect(run).toHaveBeenCalledTimes(1);
  });

  test("useCommandAction outside provider throws a clear error", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Action id="a" label="A" run={() => {}} />)).toThrow(
      "useCommandAction needs a CommandActionsProvider",
    );
    spy.mockRestore();
  });

  test("one shortcut press runs only the winning registration", () => {
    const first = vi.fn();
    const second = vi.fn();
    render(
      <CommandActionsProvider>
        <Action id="a" label="A" run={first} shortcut="go" />
        <Action id="a" label="A" run={second} shortcut="go" />
      </CommandActionsProvider>,
    );
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "g", altKey: true, cancelable: true }),
    );
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
