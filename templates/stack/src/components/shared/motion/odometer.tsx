/**
 * @file odometer.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Number odometer: each digit is a column of 0-9 that rolls to its place, so a
 *   change reads like a meter. Screen readers get the formatted value only. Use AnimatedNumber
 *   to count instead.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { ODOMETER_SPRING } from "@/constants/motion";
import { formatNumber } from "./animated-number";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * A number whose digits roll.
 * @param props.value The number.
 * @param props.decimals Fraction digits; 0 by default.
 * @param props.suffix Unit after the number, e.g. "%".
 */
export const Odometer = ({
  value,
  decimals = 0,
  suffix = "",
}: {
  value: number;
  decimals?: number;
  suffix?: string;
}) => {
  const reduced = usePrefersReducedMotion();
  const text = formatNumber(value, decimals, suffix);
  return (
    <span className="inline-flex tabular-nums">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {reduced
          ? text
          : [...text].map((char, index) => {
              const digit = Number(char);
              // Keyed from the right, so units stay units when the number grows a digit.
              const key = text.length - index;
              if (Number.isNaN(digit) || char === " ") return <span key={key}>{char}</span>;
              return (
                <span key={key} className="relative inline-block h-lh overflow-hidden">
                  <motion.span
                    data-digit=""
                    className="flex flex-col"
                    initial={false}
                    animate={{ y: `${-digit * 10}%` }}
                    transition={ODOMETER_SPRING}
                  >
                    {DIGITS.map((d) => (
                      <span key={d}>{d}</span>
                    ))}
                  </motion.span>
                </span>
              );
            })}
      </span>
    </span>
  );
};
