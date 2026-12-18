/**
 * @file menu-demos.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Gallery: menus, popovers and inputs.
 *   i18n-ignore-file: dev-only gallery behind MOTION_GALLERY; its demo copy stays English.
 * @whererun [CLIENT]
 */

"use client";

import { useState } from "react";
import { FieldFeedback } from "@/components/shared/motion/field-feedback";
import { HoverMenu } from "@/components/shared/motion/hover-menu";
import { InputClear } from "@/components/shared/motion/input-clear";
import { MenuMorph } from "@/components/shared/motion/menu-morph";
import { PopoverMotion } from "@/components/shared/motion/popover-motion";
import { Press } from "@/components/shared/motion/press";
import { SearchExpand } from "@/components/shared/motion/search-expand";
import { SlideDirection } from "@/components/shared/motion/slide-direction";
import { TabIndicator, tabId } from "@/components/shared/motion/tab-indicator";
import { Input } from "@/components/ui/input";
import { GalleryTile } from "./gallery-tile";

const BUTTON = "bg-secondary text-secondary-fg concentric px-3 py-2 text-sm";
const TABS = [
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
];

/** Menus, popovers and inputs. */
export const MenuDemos = () => {
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState("main");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("invoices");
  const [name, setName] = useState("");
  const [tab, setTab] = useState("day");
  const [page, setPage] = useState(0);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <GalleryTile name="PopoverMotion">
        <div className="relative">
          <Press className={BUTTON} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            Options
          </Press>
          <PopoverMotion
            open={open}
            side="bottom"
            className="surface-3 frame absolute start-0 top-full z-10 mt-2 text-sm"
          >
            <p>Grows from the button.</p>
          </PopoverMotion>
        </div>
      </GalleryTile>
      <GalleryTile name="HoverMenu">
        <HoverMenu
          className="surface-2 frame"
          items={["Export", "Share", "Move"].map((label) => ({
            id: label,
            label,
            submenu: (
              <ul>
                <li>{label} as file</li>
                <li>{label} as link</li>
              </ul>
            ),
          }))}
        />
      </GalleryTile>
      <GalleryTile name="MenuMorph">
        <MenuMorph
          panel={panel}
          className="surface-2 frame text-sm"
          panels={{
            main: (
              <Press className={BUTTON} onClick={() => setPanel("share")}>
                Share →
              </Press>
            ),
            share: (
              <div className="flex flex-col gap-2">
                <span>Copy link · Email · Embed code</span>
                <Press className={BUTTON} onClick={() => setPanel("main")}>
                  ← Back
                </Press>
              </div>
            ),
          }}
        />
      </GalleryTile>
      <GalleryTile name="SearchExpand">
        <SearchExpand label="Search" value={query} onChange={setQuery} />
      </GalleryTile>
      <GalleryTile name="InputClear">
        <InputClear
          label="Filter"
          value={filter}
          onChange={setFilter}
          onClear={() => setFilter("")}
        />
      </GalleryTile>
      <GalleryTile name="FieldFeedback">
        <FieldFeedback
          error={name && name.length < 3 ? "At least 3 letters." : undefined}
          saved={name.length >= 3}
        >
          {(describedBy) => (
            <Input
              aria-label="Name"
              aria-describedby={describedBy}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </FieldFeedback>
      </GalleryTile>
      <GalleryTile name="TabIndicator">
        <div className="flex flex-col gap-2">
          <TabIndicator tabs={TABS} value={tab} onChange={setTab} panelId="gallery-tabs" />
          <p
            id="gallery-tabs"
            role="tabpanel"
            aria-labelledby={tabId("gallery-tabs", tab)}
            className="text-sm"
          >
            {tab}
          </p>
        </div>
      </GalleryTile>
      <GalleryTile name="SlideDirection">
        <Press className={BUTTON} onClick={() => setPage((p) => Math.max(0, p - 1))}>
          ←
        </Press>
        <SlideDirection index={page}>
          <span className="text-sm">Step {page + 1}</span>
        </SlideDirection>
        <Press className={BUTTON} onClick={() => setPage((p) => p + 1)}>
          →
        </Press>
      </GalleryTile>
    </div>
  );
};
