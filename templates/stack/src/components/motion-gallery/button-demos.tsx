/**
 * @file button-demos.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Gallery: buttons, toggles and checks.
 *   i18n-ignore-file: dev-only gallery behind MOTION_GALLERY; its demo copy stays English.
 * @whererun [CLIENT]
 */

"use client";

import { useState } from "react";
import { CheckDraw } from "@/components/shared/motion/check-draw";
import { CheckboxCheck } from "@/components/shared/motion/checkbox-check";
import { ExpandingButton } from "@/components/shared/motion/expanding-button";
import { HoldToConfirm } from "@/components/shared/motion/hold-to-confirm";
import { MorphIcon } from "@/components/shared/motion/morph-icon";
import { Press } from "@/components/shared/motion/press";
import { ProgressButton } from "@/components/shared/motion/progress-button";
import { TextSwap } from "@/components/shared/motion/text-swap";
import { ThemeSwitch } from "@/components/shared/motion/theme-switch";
import { ToggleSquash } from "@/components/shared/motion/toggle-squash";
import { GalleryTile } from "./gallery-tile";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const SAVE = ["Save", "Saving", "Saved"];
const BUTTON = "bg-secondary text-secondary-fg concentric px-3 py-2 text-sm";

/** Buttons, toggles and checks. */
export const ButtonDemos = () => {
  const [step, setStep] = useState(0);
  const [on, setOn] = useState(false);
  const [checked, setChecked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [held, setHeld] = useState(0);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <GalleryTile name="Press">
        <Press className={BUTTON}>Press me</Press>
      </GalleryTile>
      <GalleryTile name="ProgressButton">
        <ProgressButton
          label="Publish"
          doneLabel="Published"
          onRun={() => wait(1200)}
          className="concentric px-3 py-2 text-sm"
        />
      </GalleryTile>
      <GalleryTile name="TextSwap">
        <Press className={BUTTON} onClick={() => setStep((s) => (s + 1) % SAVE.length)}>
          <TextSwap text={SAVE[step] ?? "Save"} />
        </Press>
      </GalleryTile>
      <GalleryTile name="ToggleSquash">
        <ToggleSquash checked={on} onCheckedChange={setOn} label="Email alerts" />
      </GalleryTile>
      <GalleryTile name="CheckboxCheck">
        <CheckboxCheck checked={checked} onCheckedChange={setChecked} label="Pin to top" />
      </GalleryTile>
      <GalleryTile name="CheckDraw">
        <span className="text-success">
          <CheckDraw drawn={checked} className="size-5" />
        </span>
      </GalleryTile>
      <GalleryTile name="HoldToConfirm">
        <HoldToConfirm onConfirm={() => setHeld((n) => n + 1)}>
          Hold to delete ({held})
        </HoldToConfirm>
      </GalleryTile>
      <GalleryTile name="MorphIcon">
        <Press
          className={BUTTON}
          aria-label={copied ? "Copied" : "Copy"}
          onClick={() => setCopied((c) => !c)}
        >
          <MorphIcon state={copied ? "b" : "a"} a="⧉" b="✓" />
        </Press>
      </GalleryTile>
      <GalleryTile name="ExpandingButton">
        <ExpandingButton icon="★" label="Star" onClick={() => {}} />
      </GalleryTile>
      <GalleryTile name="ThemeSwitch">
        <ThemeSwitch />
      </GalleryTile>
    </div>
  );
};
