/**
 * @file expressive-demos.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Gallery: the expressive tier. Kept away from data, tables and forms in real pages.
 *   i18n-ignore-file: dev-only gallery behind MOTION_GALLERY; its demo copy stays English.
 * @whererun [CLIENT]
 */

"use client";

import { useState } from "react";
import { CardStack } from "@/components/shared/motion/expressive/card-stack";
import { CarouselDepth } from "@/components/shared/motion/expressive/carousel-depth";
import { useConfetti } from "@/components/shared/motion/expressive/confetti";
import { GooeyPlus } from "@/components/shared/motion/expressive/gooey-plus";
import { LikeButton } from "@/components/shared/motion/expressive/like-button";
import { Magnetic } from "@/components/shared/motion/expressive/magnetic";
import { OrganicShimmer } from "@/components/shared/motion/expressive/organic-shimmer";
import { Overscroll } from "@/components/shared/motion/expressive/overscroll";
import { Spotlight } from "@/components/shared/motion/expressive/spotlight";
import { TextDecode } from "@/components/shared/motion/expressive/text-decode";
import { Tilt } from "@/components/shared/motion/expressive/tilt";
import { Press } from "@/components/shared/motion/press";
import { toast } from "@/lib/feedback/toast-store";
import { GalleryTile } from "./gallery-tile";

const BUTTON = "bg-secondary text-secondary-fg concentric px-3 py-2 text-sm";
const CARD = "surface-2 frame text-sm";
const SLIDES = ["Starter", "Team", "Business"];

/** The expressive tier. */
export const ExpressiveDemos = () => {
  const [liked, setLiked] = useState(false);
  const [slide, setSlide] = useState(1);
  const [decode, setDecode] = useState(0);
  const confetti = useConfetti();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <GalleryTile name="LikeButton">
        <LikeButton liked={liked} onLikedChange={setLiked} label="Like" />
      </GalleryTile>
      <GalleryTile name="GooeyPlus">
        <div className="grid h-8 w-full place-items-end">
          <GooeyPlus
            label="Create"
            actions={[
              { label: "Note", onSelect: () => toast("New note") },
              { label: "Task", onSelect: () => toast("New task") },
              { label: "Event", onSelect: () => toast("New event") },
            ]}
          />
        </div>
      </GalleryTile>
      <GalleryTile name="TextDecode">
        <span key={decode} className="text-lg">
          <TextDecode text="ACCESS GRANTED" />
        </span>
        <Press className={BUTTON} onClick={() => setDecode((d) => d + 1)}>
          Replay
        </Press>
      </GalleryTile>
      <GalleryTile name="Confetti">
        <Press className={BUTTON} onClick={(e) => confetti.burst(e.currentTarget)}>
          Celebrate
        </Press>
        {confetti.node}
      </GalleryTile>
      <GalleryTile name="Tilt">
        <Tilt>
          <div className={CARD}>Lean toward the pointer</div>
        </Tilt>
        <Tilt mode="velocity">
          <div className={CARD}>Drag me fast</div>
        </Tilt>
      </GalleryTile>
      <GalleryTile name="CardStack">
        <div className="grid w-full place-items-center py-5">
          <CardStack
            cards={["Q1", "Q2", "Q3"].map((q) => (
              <Press key={q} className="px-5 py-4 text-sm">
                {q} report
              </Press>
            ))}
          />
        </div>
      </GalleryTile>
      <GalleryTile name="CarouselDepth">
        <div className="w-full">
          <CarouselDepth
            label="Plans"
            items={SLIDES.map((s) => (
              <p key={s} className="py-5 text-center font-semibold">
                {s}
              </p>
            ))}
            index={slide}
            onIndexChange={setSlide}
          />
        </div>
      </GalleryTile>
      <GalleryTile name="OrganicShimmer">
        <OrganicShimmer>
          <div className="p-5 text-sm">Something new is here.</div>
        </OrganicShimmer>
      </GalleryTile>
      <GalleryTile name="Magnetic">
        <Magnetic>
          <Press className={BUTTON}>Get started</Press>
        </Magnetic>
      </GalleryTile>
      <GalleryTile name="Spotlight">
        <Spotlight className={CARD}>Move the pointer over me</Spotlight>
      </GalleryTile>
      <GalleryTile name="Overscroll">
        <Overscroll className="h-8 w-full overflow-y-auto text-sm">
          <p className="p-3">Scroll past the end of this box.</p>
        </Overscroll>
      </GalleryTile>
    </div>
  );
};
