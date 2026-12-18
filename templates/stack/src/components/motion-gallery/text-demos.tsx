/**
 * @file text-demos.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Gallery: numbers and text.
 *   i18n-ignore-file: dev-only gallery behind MOTION_GALLERY; its demo copy stays English.
 * @whererun [CLIENT]
 */

"use client";

import { useState } from "react";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { LearnMoreHover } from "@/components/shared/motion/learn-more-hover";
import { NumberPop } from "@/components/shared/motion/number-pop";
import { Odometer } from "@/components/shared/motion/odometer";
import { Press } from "@/components/shared/motion/press";
import { ShimmerText } from "@/components/shared/motion/shimmer-text";
import { TextReveal } from "@/components/shared/motion/text-reveal";
import { GalleryTile } from "./gallery-tile";

const BUTTON = "bg-secondary text-secondary-fg concentric px-3 py-2 text-sm";

/** Numbers and text. */
export const TextDemos = () => {
  const [n, setN] = useState(1284);
  const bump = () => setN((v) => v + 1 + Math.floor((v * 7) % 97));
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <GalleryTile name="AnimatedNumber">
        <span className="text-xl font-semibold">
          <AnimatedNumber value={n} />
        </span>
        <Press className={BUTTON} onClick={bump}>
          Add
        </Press>
      </GalleryTile>
      <GalleryTile name="Odometer">
        <span className="text-xl font-semibold">
          <Odometer value={n} />
        </span>
        <Press className={BUTTON} onClick={bump}>
          Add
        </Press>
      </GalleryTile>
      <GalleryTile name="NumberPop">
        <span className="bg-accent text-accent-fg rounded-full px-2 text-sm">
          <NumberPop value={n % 10} />
        </span>
        <Press className={BUTTON} onClick={bump}>
          Add
        </Press>
      </GalleryTile>
      <GalleryTile name="ShimmerText">
        <ShimmerText>Generating report…</ShimmerText>
      </GalleryTile>
      <GalleryTile name="TextReveal">
        <span className="text-lg font-semibold">
          <TextReveal text="Every transition, one import away" />
        </span>
      </GalleryTile>
      <GalleryTile name="LearnMoreHover">
        <LearnMoreHover href="/overview">Learn more</LearnMoreHover>
      </GalleryTile>
    </div>
  );
};
