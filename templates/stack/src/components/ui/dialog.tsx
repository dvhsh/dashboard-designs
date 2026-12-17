/**
 * @file dialog.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Modal dialog on the native <dialog>: showModal traps focus and makes the page inert. Escape and a backdrop click close it; focus goes back to whatever opened it.
 * @whererun [CLIENT]
 */

"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";

/**
 * A modal dialog. Its children mount only while open, so `autoFocus` inside sets the first focus.
 * @param props.open Whether it shows.
 * @param props.onClose Called on Escape or a backdrop click; set `open` to false in it.
 * @param props.title Heading; names the dialog.
 * @param props.description Text that describes it to screen readers.
 * @param props.className Replaces the box's placement and look (a sheet pins it to an edge).
 * @param props.wrap Wraps the title and body, e.g. in an animated panel.
 */
export const Dialog = ({
  open,
  onClose,
  title,
  description,
  className = "surface-3 frame rounded-3 m-auto w-full max-w-md p-6",
  wrap = (content) => content,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  className?: string;
  wrap?: (content: ReactNode) => ReactNode;
  children: ReactNode;
}) => {
  const ref = useRef<HTMLDialogElement>(null);
  const shown = useRef(false);
  const returnTo = useRef<HTMLElement | null>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !shown.current) {
      returnTo.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      shown.current = true;
      dialog.showModal();
    } else if (!open && shown.current) {
      shown.current = false;
      dialog.close();
      const back = returnTo.current;
      // The opener may be gone or hidden by now (a phone Menu after the screen widened).
      if (back?.isConnected && back.checkVisibility?.() !== false) back.focus();
      else {
        const main = document.querySelector<HTMLElement>("main");
        if (main) {
          if (!main.hasAttribute("tabindex")) main.tabIndex = -1;
          main.focus();
        }
      }
    }
  }, [open]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the click is the backdrop; Escape closes through onCancel.
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-desc` : undefined}
      className={`text-fg backdrop:bg-black/50 ${className}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open &&
        wrap(
          <div className="flex flex-col gap-4">
            <h2 id={`${id}-title`} className="text-lg font-semibold">
              {title}
            </h2>
            {description && (
              <p id={`${id}-desc`} className="text-muted-fg text-sm">
                {description}
              </p>
            )}
            {children}
          </div>,
        )}
    </dialog>
  );
};
