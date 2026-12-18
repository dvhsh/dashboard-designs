/**
 * @file input-clear.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Input clear with dissolve: the clear button empties the field at once and
 *   focus stays in it, while a copy of the old text blurs and fades out over it.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { DURATION, EASE_OUT, POPOVER_SCALE } from "@/constants/motion";
import { Press } from "./press";

/**
 * A text field with a clear button.
 * @param props.label Accessible name of the field; the button is "Clear <label>".
 * @param props.value The text.
 * @param props.onChange Called with each new text.
 * @param props.onClear Called when cleared; set the value to "".
 */
export const InputClear = ({
  label,
  value,
  onChange,
  onClear,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
}) => {
  const t = useTranslations("shell");
  const field = useRef<HTMLInputElement>(null);
  const [ghost, setGhost] = useState<{ id: number; text: string } | null>(null);
  return (
    <div className="relative flex items-center">
      <Input
        ref={field}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="pe-6"
      />
      <AnimatePresence>
        {ghost && (
          <motion.span
            key={ghost.id}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-sm"
            initial={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
            animate={{ opacity: 0, filter: "blur(4px)", scale: POPOVER_SCALE }}
            transition={{ duration: DURATION.slow, ease: EASE_OUT }}
            onAnimationComplete={() => setGhost(null)}
          >
            {ghost.text}
          </motion.span>
        )}
      </AnimatePresence>
      {value && (
        <Press
          aria-label={t("clear", { label })}
          onClick={() => {
            setGhost({ id: Date.now(), text: value });
            onClear();
            field.current?.focus();
          }}
          className="concentric absolute end-1 grid size-5 place-items-center"
        >
          ×
        </Press>
      )}
    </div>
  );
};
