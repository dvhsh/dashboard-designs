/**
 * @file captcha.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The captcha widget: nothing when off, the token reaches the form, every failed
 *   submit asks for a new one, and the script loads once.
 * @whererun [CLIENT]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { Captcha } from "@/components/auth/captcha";
import { CaptchaScope } from "@/components/auth/captcha-scope";
import type { CaptchaConfig } from "@/lib/captcha/config";
import type { CaptchaRenderOptions } from "@/lib/captcha/provider";
import { CAPTCHA_PROVIDERS } from "@/lib/captcha/providers";
import { act, render } from "../../_helpers/render";

let options: CaptchaRenderOptions | undefined;
let loaded = true;
const reset = vi.fn();
CAPTCHA_PROVIDERS.test = {
  script: "https://captcha.test/api.js",
  ready: () => loaded,
  render: (_, o) => {
    options = o;
    return reset;
  },
  verify: async () => ({ success: true, codes: [] }),
};
const config: CaptchaConfig = { provider: "test", siteKey: "site", mode: "interactive" };

const views: { unmount: () => void; rerender?: (ui: React.ReactNode) => void }[] = [];
const mount = (value: CaptchaConfig | null, attempt: unknown = {}) => {
  const view = render(
    <CaptchaScope config={value}>
      <form>
        <Captcha attempt={attempt} action="magic-link" />
      </form>
    </CaptchaScope>,
  );
  views.push(view);
  return view;
};
const token = () =>
  (document.querySelector("input[name=captcha]") as HTMLInputElement | null)?.value;

afterEach(() => {
  for (const v of views.splice(0)) v.unmount();
  for (const s of document.querySelectorAll("script[src='https://captcha.test/api.js']"))
    s.remove();
  options = undefined;
  loaded = true;
  reset.mockReset();
});

describe("Captcha", () => {
  test("off: no field and no script", () => {
    mount(null);
    expect(document.querySelector("input[name=captcha]")).toBeNull();
    expect(document.querySelector("script[src='https://captcha.test/api.js']")).toBeNull();
  });

  test("the token reaches the form", () => {
    mount(config);
    expect(options?.siteKey).toBe("site");
    expect(options?.action).toBe("magic-link");
    act(() => options?.onToken("abc"));
    expect(token()).toBe("abc");
  });

  test("a failed submit asks for a new token", () => {
    const first = {};
    const view = render(
      <CaptchaScope config={config}>
        <Captcha attempt={first} action="sign-in" />
      </CaptchaScope>,
    );
    views.push(view);
    act(() => options?.onToken("used"));
    view.rerender(
      <CaptchaScope config={config}>
        <Captcha attempt={{ error: "account.errors.captcha" }} action="sign-in" />
      </CaptchaScope>,
    );
    expect(reset).toHaveBeenCalledTimes(1);
  });

  test("a script that cannot load says so instead of failing every submit", () => {
    loaded = false;
    mount(config);
    const tag = document.querySelector("script[src='https://captcha.test/api.js']");
    act(() => {
      tag?.dispatchEvent(new Event("error"));
    });
    expect(document.body.textContent).toContain("The human check could not load");
  });

  test("the script loads once for two widgets", () => {
    loaded = false;
    mount(config);
    mount(config);
    expect(document.querySelectorAll("script[src='https://captcha.test/api.js']")).toHaveLength(1);
  });
});
