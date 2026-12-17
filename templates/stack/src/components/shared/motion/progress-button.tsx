/**
 * @file progress-button.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Button to progress: the button fills as its own progress bar while the action
 *   runs, shows a drawn tick and the done label, then returns. Presses while busy do nothing.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  DURATION,
  EASE_OUT,
  PROGRESS_DONE_MS,
  ROUTE_PROGRESS_CAP,
  ROUTE_PROGRESS_TRICKLE,
} from "@/constants/motion";
import { CheckDraw } from "./check-draw";
import { Press } from "./press";
import { TextSwap } from "./text-swap";

type State = "idle" | "running" | "done";

/**
 * A button that becomes its own progress bar.
 * @param props.onRun The action. Its promise settles the button.
 * @param props.onError Called when the action fails; the button goes back to idle.
 * @param props.label Text while idle.
 * @param props.doneLabel Text once done.
 * @param props.className Classes for the button.
 */
export const ProgressButton = ({
  onRun,
  onError,
  label,
  doneLabel,
  className = "",
}: {
  onRun: () => Promise<void>;
  onError?: (error: unknown) => void;
  label: string;
  doneLabel: string;
  className?: string;
}) => {
  const [state, setState] = useState<State>("idle");
  const busy = useRef(false);
  useEffect(() => {
    if (state !== "done") return;
    const timer = setTimeout(() => {
      busy.current = false;
      setState("idle");
    }, PROGRESS_DONE_MS);
    return () => clearTimeout(timer);
  }, [state]);
  const run = async () => {
    if (busy.current) return;
    busy.current = true;
    setState("running");
    try {
      await onRun();
      setState("done");
    } catch (error) {
      busy.current = false;
      setState("idle");
      onError?.(error);
    }
  };
  return (
    <Press
      data-state={state}
      aria-busy={state === "running"}
      onClick={run}
      className={`bg-accent text-accent-fg relative inline-flex items-center gap-2 overflow-hidden ${className}`}
    >
      <motion.span
        aria-hidden="true"
        className="bg-accent-fg/20 absolute inset-0 origin-left"
        initial={false}
        animate={{ scaleX: state === "idle" ? 0 : state === "running" ? ROUTE_PROGRESS_CAP : 1 }}
        transition={
          state === "running"
            ? { duration: ROUTE_PROGRESS_TRICKLE, ease: EASE_OUT }
            : { duration: DURATION.base, ease: EASE_OUT }
        }
      />
      {state === "done" && <CheckDraw drawn className="relative size-4" />}
      <span className="relative">
        <TextSwap text={state === "done" ? doneLabel : label} />
      </span>
    </Press>
  );
};
