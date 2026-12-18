/**
 * @file webhooks-manage.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A new or changed endpoint shows without a manual reload: the page refreshes its server data in place and the one-time secret stays on screen with a Copy button.
 * @whererun [CLIENT]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { act, render } from "../../_helpers/render";

const refresh = vi.fn();
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), refresh }),
  usePathname: () => "/settings/webhooks",
}));

const createEndpointAction = vi.fn(async () => ({ ok: true, secret: "whsec_new" }));
const setEnabledAction = vi.fn(async () => ({ ok: true }));
vi.mock("@/app/[locale]/(dashboard)/settings/webhooks/actions", () => ({
  createEndpointAction,
  setEnabledAction,
  sendTestAction: vi.fn(),
  rotateSecretAction: vi.fn(),
  deleteEndpointAction: vi.fn(),
  redeliverAction: vi.fn(),
}));

const toast = vi.fn();
vi.mock("@/lib/feedback/toast-store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/feedback/toast-store")>()),
  toast,
}));

const { WebhooksManage } = await import("@/components/webhooks/webhooks-manage");

const endpoint = {
  id: "e1",
  url: "https://example.com/hook",
  events: ["project.created"],
  enabled: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  deliveries: [],
};

const mounted: { unmount: () => void }[] = [];
afterEach(() => {
  for (const m of mounted.splice(0)) m.unmount();
  refresh.mockClear();
});

const button = (container: HTMLElement, name: string) =>
  [...container.querySelectorAll("button")].find((b) => b.textContent?.trim() === name);

describe("WebhooksManage", () => {
  test("adding an endpoint refreshes the list and keeps the secret shown", async () => {
    const view = render(<WebhooksManage endpoints={[]} />);
    mounted.push(view);
    const form = view.container.querySelector("form") as HTMLFormElement;
    (form.querySelector("input[name=url]") as HTMLInputElement).value = "https://example.com/hook";
    await act(async () => form.requestSubmit());
    await act(() => new Promise((r) => setTimeout(r, 0)));
    expect(createEndpointAction).toHaveBeenCalled();
    expect(view.container.textContent).toContain("whsec_new");
    expect(refresh).toHaveBeenCalled();
  });

  test("the one-time secret has a Copy button that copies it and says so", async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const view = render(<WebhooksManage endpoints={[]} />);
    mounted.push(view);
    const form = view.container.querySelector("form") as HTMLFormElement;
    (form.querySelector("input[name=url]") as HTMLInputElement).value = "https://example.com/hook";
    await act(async () => form.requestSubmit());
    await act(() => new Promise((r) => setTimeout(r, 0)));
    await act(async () => button(view.container, "Copy")?.click());
    expect(writeText).toHaveBeenCalledWith("whsec_new");
    expect(toast).toHaveBeenCalledWith("Copied");
  });

  test("turning an endpoint off refreshes in place", async () => {
    const view = render(<WebhooksManage endpoints={[endpoint]} />);
    mounted.push(view);
    await act(async () => button(view.container, "Turn off")?.click());
    await act(() => new Promise((r) => setTimeout(r, 0)));
    expect(setEnabledAction).toHaveBeenCalledWith("e1", false);
    expect(refresh).toHaveBeenCalled();
  });
});
