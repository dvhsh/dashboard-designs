/**
 * @file text-reveal.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Text reveal: a heading enters word by word on first paint, on the stagger
 *   tokens. Screen readers read it as one string.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { EASED, RISE_OFFSET, stagger } from "@/constants/motion";

/**
 * Text whose words rise in turn.
 * @param props.text The text.
 */
export const TextReveal = ({ text }: { text: string }) => (
  <span>
    <span className="sr-only">{text}</span>
    <span aria-hidden="true">
      {text.split(/\s+/).map((word, index) => (
        <motion.span
          // biome-ignore lint/suspicious/noArrayIndexKey: words repeat; position is identity
          key={index}
          data-word=""
          className="inline-block whitespace-pre"
          initial={{ opacity: 0, y: RISE_OFFSET }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...EASED, delay: stagger(index) }}
        >
          {index === 0 ? word : ` ${word}`}
        </motion.span>
      ))}
    </span>
  </span>
);
