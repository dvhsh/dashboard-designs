/**
 * @file switcher-select.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The switcher's controls: a button naming the active workspace that opens a list of the others (switching reloads, so every page reads the new one), and a dialog to create one.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { setActiveWorkspaceAction } from "@/app/[locale]/(dashboard)/workspaces/actions";
import { PopoverMotion } from "@/components/shared/motion/popover-motion";
import { Press } from "@/components/shared/motion/press";
import { CreateWorkspaceDialog } from "@/components/workspaces/create-workspace-dialog";
import { useText } from "@/i18n/use-text";

/** Props: the workspaces and the active one's id ("" for none). */
export type SwitcherSelectProps = { workspaces: { id: string; name: string }[]; active: string };

/** The switcher button, its list and the create dialog. */
export const SwitcherSelect = ({ workspaces, active }: SwitcherSelectProps) => {
  const t = useTranslations("workspaces");
  const text = useText();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [switchError, setSwitchError] = useState<string>();
  const current = workspaces.find((w) => w.id === active);

  // A press outside closes the list.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !box.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const choose = async (workspace: string) => {
    setOpen(false);
    if (workspace === active) return;
    const state = await setActiveWorkspaceAction(workspace).catch(() => ({
      error: "workspaces.errors.refused",
    }));
    if (state.error) setSwitchError(state.error);
    else window.location.reload();
  };

  return (
    // Escape from the button or the list closes it and puts focus back on the button.
    // biome-ignore lint/a11y/noStaticElementInteractions: the keys come from the button and list inside
    <div
      ref={box}
      className="relative flex min-w-0 flex-col gap-1"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <Press
        ref={button}
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={t("switchFrom", { name: current?.name ?? t("none") })}
        onClick={() => setOpen((o) => !o)}
        className="concentric bg-surface-1 flex min-h-6 max-w-full items-center gap-2 border px-3 text-sm"
      >
        <span className="truncate">{current?.name ?? t("none")}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="text-muted-fg size-3 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </Press>
      <PopoverMotion
        open={open}
        side="bottom"
        className="surface-3 frame concentric absolute start-0 top-full z-40 mt-1 w-3xs p-1"
      >
        <ul id={`${id}-list`} className="flex flex-col">
          {workspaces.map((w) => (
            <li key={w.id}>
              <Press
                aria-current={w.id === active ? "true" : undefined}
                onClick={() => choose(w.id)}
                className="concentric hover:bg-secondary flex min-h-6 w-full items-center justify-between gap-2 px-3 text-start text-sm"
              >
                <span className="truncate">{w.name}</span>
                {w.id === active ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="text-accent size-3 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                ) : null}
              </Press>
            </li>
          ))}
          <li className={workspaces.length > 0 ? "border-border mt-1 border-t pt-1" : undefined}>
            <Press
              onClick={() => {
                setOpen(false);
                setCreating(true);
              }}
              className="concentric hover:bg-secondary text-muted-fg flex min-h-6 w-full items-center px-3 text-start text-sm"
            >
              {t("new")}
            </Press>
          </li>
        </ul>
      </PopoverMotion>
      {switchError ? <p className="text-danger text-sm">{text(switchError)}</p> : null}
      <CreateWorkspaceDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
};
