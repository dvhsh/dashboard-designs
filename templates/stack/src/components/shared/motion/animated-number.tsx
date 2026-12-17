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

/**
 * `n` as text with separators, `decimals` places and a suffix.
 * @param n The number.
 * @param decimals Fraction digits.
 * @param suffix Appended text, e.g. "%".
 */
export const formatNumber = (n: number, decimals = 0, suffix = ""): string =>
  `${n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;

/**
 * A number that counts to `value`.
 * @param props.value The number to show.
 * @param props.decimals Fraction digits; 0 by default.
 * @param props.suffix Unit after the number, e.g. "%".
 */
export const AnimatedNumber = ({
  value,
  decimals = 0,
  suffix = "",
}: {
  value: number;
  decimals?: number;
  suffix?: string;
}) => {
  const format = (n: number) => formatNumber(n, decimals, suffix);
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
