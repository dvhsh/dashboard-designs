/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The motion gallery: every motion component, strict and expressive, live. 404
 *   unless MOTION_GALLERY=true (the bench sets it); never in the nav.
 *   i18n-ignore-file: dev-only gallery behind MOTION_GALLERY; its demo copy stays English.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonDemos } from "@/components/motion-gallery/button-demos";
import { GALLERY_ENTRIES } from "@/components/motion-gallery/entries";
import { ExpressiveDemos } from "@/components/motion-gallery/expressive-demos";
import { ListDemos } from "@/components/motion-gallery/list-demos";
import { MenuDemos } from "@/components/motion-gallery/menu-demos";
import { PrincipleDemos } from "@/components/motion-gallery/principle-demos";
import { TextDemos } from "@/components/motion-gallery/text-demos";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Motion" };

/** Every motion component, by section. */
const MotionPage = () => {
  if (!env.MOTION_GALLERY) notFound();
  return (
    <main id="main" className="mx-auto flex max-w-5xl flex-col gap-5 p-5">
      <h1 className="text-xl font-semibold">Motion</h1>
      <section aria-labelledby="buttons" className="flex flex-col gap-3">
        <h2 id="buttons" className="font-semibold">
          Buttons and toggles
        </h2>
        <ButtonDemos />
      </section>
      <section aria-labelledby="numbers" className="flex flex-col gap-3">
        <h2 id="numbers" className="font-semibold">
          Numbers and text
        </h2>
        <TextDemos />
      </section>
      <section aria-labelledby="menus" className="flex flex-col gap-3">
        <h2 id="menus" className="font-semibold">
          Menus and inputs
        </h2>
        <MenuDemos />
      </section>
      <section aria-labelledby="lists" className="flex flex-col gap-3">
        <h2 id="lists" className="font-semibold">
          Lists and surfaces
        </h2>
        <ListDemos />
      </section>
      <section aria-labelledby="expressive" className="flex flex-col gap-3">
        <h2 id="expressive" className="font-semibold">
          Expressive
        </h2>
        <p className="text-muted-fg text-sm">Never in tables, forms or data views; one per page.</p>
        <ExpressiveDemos />
      </section>
      <section aria-labelledby="principles" className="flex flex-col gap-3">
        <h2 id="principles" className="font-semibold">
          Principles
        </h2>
        <p className="text-muted-fg text-sm">
          Closure, unfinished tasks, empty states, inline notices.
        </p>
        <PrincipleDemos />
      </section>
      <section aria-labelledby="wiring" className="flex flex-col gap-3">
        <h2 id="wiring" className="font-semibold">
          Wired app-wide
        </h2>
        <ul className="text-sm">
          {GALLERY_ENTRIES.filter((e) => e.section === "wiring").map((e) => (
            <li key={e.name}>
              <span className="font-medium">{e.name}</span>
              <span className="text-muted-fg"> · {e.use}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
};

export default MotionPage;
