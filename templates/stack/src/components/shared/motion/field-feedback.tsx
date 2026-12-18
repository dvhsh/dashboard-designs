/**
 * @file field-feedback.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Input feedback: a field shakes sideways when a new error appears and shows a saved tick when a save lands. Messages are announced; under reduced motion the shake is skipped.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion, useAnimate } from "motion/react";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useId } from "react";
import { DURATION, RISE_OFFSET } from "@/constants/motion";
import { announce } from "@/lib/feedback/announce";
import { CheckDraw } from "./check-draw";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

/** Shake offsets in px: small, then smaller, back to rest. */
const SHAKE = [0, -6, 6, -4, 4, 0];

/**
 * Wraps a field with error and saved feedback.
 * @param props.error Error text; a new value shakes the field.
 * @param props.saved True right after a successful save.
 * @param props.children Renders the field, given the message id for its aria-describedby.
 */
export const FieldFeedback = ({
  error,
  saved = false,
  children,
}: {
  error?: string;
  saved?: boolean;
  children: (describedBy: string) => ReactNode;
}) => {
  const t = useTranslations("shell");
  const [scope, animate] = useAnimate();
  const reduce = usePrefersReducedMotion();
  const id = useId();
  useEffect(() => {
    if (error && !reduce && scope.current)
      animate(scope.current, { x: SHAKE }, { duration: DURATION.slow });
  }, [error, reduce, animate, scope]);
  // The visible text is for sighted users; the announcer reads it out once.
  useEffect(() => (error ? announce(error, { assertive: true }) : undefined), [error]);
  useEffect(() => (saved ? announce(t("saved")) : undefined), [saved, t]);
  return (
    <div className="flex flex-col gap-1">
      <div ref={scope}>{children(id)}</div>
      <p id={id} className="h-lh text-sm">
        <AnimatePresence initial={false} mode="wait">
          {error ? (
            <motion.span
              key="error"
              className="text-danger"
              initial={{ opacity: 0, y: -RISE_OFFSET }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {error}
            </motion.span>
          ) : saved ? (
            <motion.span
              key="saved"
              className="text-success inline-flex items-center gap-1"
              initial={{ opacity: 0, y: -RISE_OFFSET }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <CheckDraw drawn className="size-3" />
              {t("saved")}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </p>
    </div>
  );
};
