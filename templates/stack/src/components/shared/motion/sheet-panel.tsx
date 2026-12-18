/**
 * @file sheet-panel.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The moving part of a sheet: slides in from its edge, carries the Close button, and a bottom sheet can be dragged down to close.
 * @whererun [CLIENT]
 */

"use client";

import { animate, motion, useDragControls, useMotionValue } from "motion/react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { SHEET_DISMISS_OFFSET, SHEET_DISMISS_VELOCITY } from "@/constants/mobile";
import { DRAG_ELASTIC, EASED, SLIDE_OFFSET, SPRING_SNAPPY } from "@/constants/motion";
import { Press } from "./press";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

/** The edge a sheet comes from. */
export type SheetSide = "start" | "end" | "bottom";

/**
 * Whether a released bottom sheet closes: dragged down past the offset, or flung down.
 * An upward fling always keeps it open.
 * @param offset Current y offset in px (positive is down).
 * @param velocity Release speed in px/s (positive is down).
 */
export const settleSheet = (offset: number, velocity: number): "open" | "close" => {
  if (velocity < -SHEET_DISMISS_VELOCITY) return "open";
  if (velocity > SHEET_DISMISS_VELOCITY) return "close";
  return offset > SHEET_DISMISS_OFFSET ? "close" : "open";
};

const FROM: Record<SheetSide, { x?: number; y?: number }> = {
  start: { x: -SLIDE_OFFSET },
  end: { x: SLIDE_OFFSET },
  bottom: { y: SLIDE_OFFSET },
};

const SHAPE: Record<SheetSide, string> = {
  start: "h-full rounded-e-3",
  end: "h-full rounded-s-3",
  bottom: "max-h-dvh rounded-t-3",
};

/**
 * A sheet's panel.
 * @param props.side The edge it comes from.
 * @param props.onClose Called by the Close button and a drag past the threshold.
 * @param props.children Title and body.
 */
export const SheetPanel = ({
  side,
  onClose,
  children,
}: {
  side: SheetSide;
  onClose: () => void;
  children: ReactNode;
}) => {
  const t = useTranslations("shell");
  const reduce = usePrefersReducedMotion();
  const y = useMotionValue(0);
  const drags = side === "bottom" && !reduce;
  // Drag starts only on the handle, so the panel's own content still scrolls on touch.
  const controls = useDragControls();
  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, ...FROM[side] }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={EASED}
      drag={drags ? "y" : false}
      dragControls={controls}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 1 - DRAG_ELASTIC }}
      style={drags ? { y } : undefined}
      onDragEnd={(_, info) => {
        if (settleSheet(y.get(), info.velocity.y) === "close") onClose();
        else animate(y, 0, SPRING_SNAPPY);
      }}
      className={`surface-3 frame relative overflow-y-auto p-5 ${SHAPE[side]}`}
    >
      {drags && <div aria-hidden className="bg-border rounded-1 mx-auto mb-3 h-1 w-6" />}
      <Press
        aria-label={t("close")}
        onClick={onClose}
        className="concentric absolute end-2 top-2 grid size-6 place-items-center text-lg"
      >
        ×
      </Press>
      {children}
    </motion.div>
  );
};
