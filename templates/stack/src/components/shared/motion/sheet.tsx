/**
 * @file sheet.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A panel pinned to a screen edge, on the native modal dialog: focus moves in, Escape and the backdrop close it, focus returns to the opener.
 * @whererun [CLIENT]
 */

"use client";

import type { ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";
import { SheetPanel, type SheetSide } from "./sheet-panel";

const PLACE: Record<SheetSide, string> = {
  start: "fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-dvh w-full max-w-xs bg-transparent p-0",
  end: "fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-xs bg-transparent p-0",
  bottom: "fixed inset-x-0 bottom-0 top-auto m-0 max-h-dvh w-full max-w-none bg-transparent p-0",
};

/**
 * A sheet: navigation on phones, a filter panel, a short form beside the page.
 * @param props.open Whether it shows.
 * @param props.onClose Called on Close, Escape, a backdrop click or a drag down; set `open` false in it.
 * @param props.title Heading; names the sheet.
 * @param props.side The edge it comes from; `end` by default.
 */
export const Sheet = ({
  open,
  onClose,
  title,
  side = "end",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  side?: SheetSide;
  children: ReactNode;
}) => (
  <Dialog
    open={open}
    onClose={onClose}
    title={title}
    className={PLACE[side]}
    wrap={(content) => (
      <SheetPanel side={side} onClose={onClose}>
        {content}
      </SheetPanel>
    )}
  >
    {children}
  </Dialog>
);
