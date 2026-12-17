/**
 * @file animated-number.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Number counter: a value springs from its last value to the new one. Screen readers and reduced motion get the final value at once.
 * @whererun [CLIENT]
 */

"use client";

import { motion, useSpring, useTransform } from "motion/react";
import { useEffect } from "react";
import { SPRING_LAYOUT } from "@/constants/motion";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

const whole = (n: number): string => Math.round(n).toLocaleString("en-US");

/**
 * A number that counts to `value`.
 * @param props.value The number to show.
 * @param props.format Turns the number into text; whole numbers with separators by default.
 */
export const AnimatedNumber = ({
  value,
  format = whole,
}: {
  value: number;
  format?: (n: number) => string;
}) => {
  const reduce = usePrefersReducedMotion();
  const spring = useSpring(value, SPRING_LAYOUT);
  const text = useTransform(spring, format);
  useEffect(() => spring.set(value), [spring, value]);
  return (
    <span className="tabular-nums">
      <span className="sr-only">{format(value)}</span>
      {reduce ? (
        <span aria-hidden="true">{format(value)}</span>
      ) : (
        <motion.span aria-hidden="true">{text}</motion.span>
      )}
    </span>
  );
};
