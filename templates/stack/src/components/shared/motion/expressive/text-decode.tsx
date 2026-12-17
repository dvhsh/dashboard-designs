/**
 * @file text-decode.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Text decode (expressive): characters scramble through random glyphs and lock
 *   in left to right. Screen readers get the final text only; reduced motion shows it at once.
 * @whererun [CLIENT]
 */

"use client";

import { useEffect, useState } from "react";
import { DECODE_STEP_MS } from "@/constants/motion";
import { usePrefersReducedMotion } from "../use-prefers-reduced-motion";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=?";

/** Steps each character scrambles before it locks. */
const STEPS_PER_CHAR = 3;

/**
 * `text` with its first `locked` characters settled and the rest scrambled.
 * @param text The final text.
 * @param locked How many characters have settled.
 */
export const scramble = (text: string, locked: number): string =>
  [...text]
    .map((char, i) =>
      i < locked || char === " "
        ? char
        : (GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? char),
    )
    .join("");

/**
 * Text that decodes itself.
 * @param props.text The final text.
 */
export const TextDecode = ({ text }: { text: string }) => {
  const reduce = usePrefersReducedMotion();
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (reduce) {
      setShown(text);
      return;
    }
    let step = 0;
    const total = text.length * STEPS_PER_CHAR;
    const timer = setInterval(() => {
      step += 1;
      setShown(scramble(text, Math.floor(step / STEPS_PER_CHAR)));
      if (step >= total) clearInterval(timer);
    }, DECODE_STEP_MS);
    return () => clearInterval(timer);
  }, [text, reduce]);
  return (
    <span className="font-mono">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shown}</span>
    </span>
  );
};
