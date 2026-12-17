/**
 * @file use-hidden-series.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the legend toggles: a series hides and returns, and the last visible series cannot be hidden.
 * @whererun [CLIENT]
 */

import { describe, expect, test } from "vitest";
import { ChartLegend } from "@/components/shared/charts/chart-legend";
import { useHiddenSeries } from "@/components/shared/charts/use-hidden-series";
import { seriesConfig } from "@/lib/charts/series";
import { act, render } from "../../../_helpers/render";

const Probe = ({ keys }: { keys: string[] }) => {
  const { hidden, toggle } = useHiddenSeries(keys);
  return <ChartLegend config={seriesConfig(keys)} hidden={hidden} onToggle={toggle} />;
};

const pressed = (c: HTMLElement) =>
  [...c.querySelectorAll("button")].map((b) => b.getAttribute("aria-pressed"));

const click = (c: HTMLElement, name: string) =>
  act(() => {
    [...c.querySelectorAll("button")].find((b) => b.textContent === name)?.click();
  });

describe("useHiddenSeries with ChartLegend", () => {
  test("a series hides and comes back", () => {
    const r = render(<Probe keys={["visits", "signups"]} />);
    expect(pressed(r.container)).toEqual(["true", "true"]);
    click(r.container, "Visits");
    expect(pressed(r.container)).toEqual(["false", "true"]);
    click(r.container, "Visits");
    expect(pressed(r.container)).toEqual(["true", "true"]);
    r.unmount();
  });

  test("the last visible series stays", () => {
    const r = render(<Probe keys={["visits", "signups"]} />);
    click(r.container, "Visits");
    click(r.container, "Signups");
    expect(pressed(r.container)).toEqual(["false", "true"]);
    const last = [...r.container.querySelectorAll("button")].find(
      (b) => b.textContent === "Signups",
    );
    expect(last?.getAttribute("aria-disabled")).toBe("true");
    click(r.container, "Visits");
    expect(last?.getAttribute("aria-disabled")).toBeNull();
    r.unmount();
  });

  test("one series has no legend", () => {
    const r = render(<Probe keys={["visits"]} />);
    expect(r.container.querySelector("ul")).toBeNull();
    r.unmount();
  });
});
