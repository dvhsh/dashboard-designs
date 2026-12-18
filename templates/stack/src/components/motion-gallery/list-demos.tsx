/**
 * @file list-demos.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Gallery: lists, stacks and surfaces.
 *   i18n-ignore-file: dev-only gallery behind MOTION_GALLERY; its demo copy stays English.
 * @whererun [CLIENT]
 */

"use client";

import { useState } from "react";
import { AvatarGroup } from "@/components/shared/motion/avatar-group";
import { EmptyState } from "@/components/shared/motion/empty-state";
import { ExpandingCard } from "@/components/shared/motion/expanding-card";
import { FloatingToolbar } from "@/components/shared/motion/floating-toolbar";
import { Press } from "@/components/shared/motion/press";
import { ProgressBar } from "@/components/shared/motion/progress-bar";
import { SelectionStack } from "@/components/shared/motion/selection-stack";
import { Sheet } from "@/components/shared/motion/sheet";
import { SortableList } from "@/components/shared/motion/sortable-list";
import { Stagger } from "@/components/shared/motion/stagger";
import { SwipeRow } from "@/components/shared/motion/swipe-row";
import { toast } from "@/lib/feedback/toast-store";
import { GalleryTile } from "./gallery-tile";

const BUTTON = "bg-secondary text-secondary-fg concentric px-3 py-2 text-sm";
const PEOPLE = [
  { name: "Ada Lovelace" },
  { name: "Alan Turing" },
  { name: "Grace Hopper" },
  { name: "Edsger Dijkstra" },
];
const ROW = "surface-2 frame text-sm";

/** Lists, stacks and surfaces. */
export const ListDemos = () => {
  const [order, setOrder] = useState(["Draft", "Review", "Ship"]);
  const [picked, setPicked] = useState<string[]>([]);
  const [items, setItems] = useState(["One", "Two"]);
  const [progress, setProgress] = useState(30);
  const [sheet, setSheet] = useState(false);
  const pick = (name: string) =>
    setPicked((all) => (all.includes(name) ? all.filter((n) => n !== name) : [...all, name]));
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <GalleryTile name="AvatarGroup">
        <AvatarGroup label="Reviewers" people={PEOPLE} />
      </GalleryTile>
      <GalleryTile name="SortableList">
        <div className="w-full">
          <SortableList
            items={order}
            getId={(s) => s}
            label={(s) => s}
            onReorder={setOrder}
            render={(s) => <div className={ROW}>{s}</div>}
          />
        </div>
      </GalleryTile>
      <GalleryTile name="ExpandingCard">
        <ExpandingCard summary="Show details">
          <p className="text-sm">Content around the card reflows.</p>
        </ExpandingCard>
      </GalleryTile>
      <GalleryTile name="Stagger">
        <Stagger className="flex gap-2">
          <div className={ROW}>A</div>
          <div className={ROW}>B</div>
          <div className={ROW}>C</div>
        </Stagger>
      </GalleryTile>
      <GalleryTile name="SwipeRow">
        <div className="w-full">
          <SwipeRow actions={[{ label: "Archive", onAction: () => toast("Archived") }]}>
            <div className={ROW}>Swipe me left</div>
          </SwipeRow>
        </div>
      </GalleryTile>
      <GalleryTile name="SelectionStack">
        {PEOPLE.map((p) => (
          <Press
            key={p.name}
            className={BUTTON}
            aria-pressed={picked.includes(p.name)}
            onClick={() => pick(p.name)}
          >
            {p.name.split(" ")[0]}
          </Press>
        ))}
        <SelectionStack
          items={picked}
          getId={(n) => n}
          render={(n) => <div className={ROW}>{n}</div>}
        />
      </GalleryTile>
      <GalleryTile name="FloatingToolbar">
        <p className="text-muted-fg text-sm">Shows while people are picked above.</p>
        <FloatingToolbar count={picked.length}>
          <Press className={BUTTON} onClick={() => setPicked([])}>
            Clear
          </Press>
        </FloatingToolbar>
      </GalleryTile>
      <GalleryTile name="EmptyState">
        <div className="flex w-full flex-col gap-2">
          <EmptyState
            empty={items.length === 0}
            fallback={<p className="text-muted-fg text-sm">Nothing here.</p>}
          >
            <ul className="flex flex-col gap-1 text-sm">
              {items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </EmptyState>
          <Press
            className={BUTTON}
            onClick={() => setItems((all) => (all.length ? [] : ["One", "Two"]))}
          >
            Toggle
          </Press>
        </div>
      </GalleryTile>
      <GalleryTile name="ProgressBar">
        <div className="flex w-full flex-col gap-2">
          <ProgressBar value={progress} label="Upload" />
          <Press className={BUTTON} onClick={() => setProgress((p) => (p >= 100 ? 0 : p + 20))}>
            Advance
          </Press>
        </div>
      </GalleryTile>
      <GalleryTile name="Sheet">
        <Press className={BUTTON} onClick={() => setSheet(true)}>
          Open sheet
        </Press>
        <Sheet open={sheet} onClose={() => setSheet(false)} title="Sheet">
          <p className="text-sm">A native modal dialog that slides in.</p>
        </Sheet>
      </GalleryTile>
      <GalleryTile name="Toaster">
        <Press
          className={BUTTON}
          onClick={() => toast(`Saved at ${new Date().toLocaleTimeString()}`)}
        >
          Toast
        </Press>
      </GalleryTile>
    </div>
  );
};
