/**
 * @file setup-checklist.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Zeigarnik effect: unfinished setup stays in mind, so show what is left as
 *   "N of M done" with the open steps first. Steps come from server state. Hide is kept per
 *   browser; when storage is blocked it holds for the visit. The finished state shows once.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { Press } from "@/components/shared/motion/press";
import { ProgressBar } from "@/components/shared/motion/progress-bar";
import { PrefetchLink } from "@/components/shared/prefetch-link";
import type { SetupStep } from "@/lib/setup/steps";

const read = (key: string): boolean => {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
};

const write = (key: string): void => {
  try {
    localStorage.setItem(key, "1");
  } catch {
    // Storage blocked: hidden for this visit only.
  }
};

/**
 * The setup checklist.
 * @param props.steps Steps, in the order to do them.
 * @param props.storageKey Where Hide is kept.
 */
export const SetupChecklist = ({
  steps,
  storageKey = "setup-hidden",
}: {
  steps: SetupStep[];
  storageKey?: string;
}) => {
  const t = useTranslations("shell.setup");
  const tr = useTranslations();
  const heading = useId();
  const [hidden, setHidden] = useState(true);
  const done = steps.filter((s) => s.done).length;
  const finished = steps.length > 0 && done === steps.length;
  useEffect(() => setHidden(read(storageKey)), [storageKey]);
  // The finished state shows once: this visit, not the next.
  useEffect(() => {
    if (finished) write(storageKey);
  }, [finished, storageKey]);
  if (hidden || steps.length === 0) return null;

  const ordered = [...steps.filter((s) => !s.done), ...steps.filter((s) => s.done)];

  return (
    <section aria-labelledby={heading} className="surface-1 concentric flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id={heading} className="font-semibold">
          {finished ? t("done") : t("title")}
        </h2>
        <Press
          className="text-muted-fg text-sm hover:underline"
          onClick={() => {
            write(storageKey);
            setHidden(true);
          }}
        >
          {t("hide")}
        </Press>
      </div>
      <p className="text-muted-fg text-sm">{t("progress", { done, total: steps.length })}</p>
      <ProgressBar value={done} max={steps.length} label={t("progressLabel")} />
      <ul className="flex flex-col gap-2 text-sm">
        {ordered.map((step) => (
          <li key={step.id} className={step.done ? "text-muted-fg line-through" : ""}>
            {step.done ? (
              tr(step.label)
            ) : (
              <PrefetchLink href={step.href} className="inline-flex items-center">
                {tr(step.label)}
              </PrefetchLink>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};
