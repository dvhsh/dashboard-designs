/**
 * @file language-menu.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The language menu: hidden until a second real language exists, and choosing one
 *   keeps the page and switches its locale.
 * @whererun [CLIENT]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { CommandActionsProvider } from "@/components/shared/command-actions-provider";
import { LanguageMenu, realLocales } from "@/components/shared/language-menu";
import { act, render } from "../../_helpers/render";

const replace = vi.fn();
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/records",
}));

const views: { unmount: () => void }[] = [];
const mount = (locales: string[]) =>
  views.push(
    render(
      <CommandActionsProvider>
        <LanguageMenu locales={locales} />
      </CommandActionsProvider>,
    ),
  );

afterEach(() => {
  for (const v of views.splice(0)) v.unmount();
  replace.mockReset();
});

describe("realLocales", () => {
  test("drops the test language", () => {
    expect(realLocales(["en", "en-XA", "de"])).toEqual(["en", "de"]);
  });
});

describe("LanguageMenu", () => {
  test("renders nothing for English alone, or English and the test language", () => {
    mount(["en"]);
    mount(["en", "en-XA"]);
    expect(document.querySelector("select")).toBeNull();
  });

  test("lists each language by its own name and switches the page's locale", () => {
    mount(["en", "de"]);
    const select = document.querySelector("select") as HTMLSelectElement;
    expect(select.value).toBe("en");
    expect([...select.options].map((o) => o.textContent)).toEqual(["English", "Deutsch"]);
    act(() => {
      select.value = "de";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(replace).toHaveBeenCalledWith("/records", { locale: "de" });
  });
});
