/**
 * @file use-sign-out.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description useSignOut: ends the session, then loads sign-in as a full page, so no cached data (name, workspaces, records) survives for the next person on the same tab.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { act, render } from "../../_helpers/render";

const signOutAction = vi.fn(async () => "/de/sign-in");
vi.mock("@/app/[locale]/(dashboard)/settings/actions", () => ({ signOutAction }));

const { useSignOut } = await import("@/components/auth/use-sign-out");

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useSignOut", () => {
  test("signs out, then hard-navigates to the path the server gives", async () => {
    const go = vi.fn();
    let signOut: () => Promise<void> = async () => {};
    const Probe = () => {
      signOut = useSignOut(go);
      return null;
    };
    render(<Probe />);
    await act(() => signOut());
    expect(signOutAction).toHaveBeenCalledOnce();
    expect(go).toHaveBeenCalledWith("/de/sign-in");
  });
});
