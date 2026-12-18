/**
 * @file steps.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Steps for help pages: an ordered list where each item says Step N of M.
 * @whererun [SHARED]
 */

import { useTranslations } from "next-intl";
import { Children, type ReactNode } from "react";

/**
 * A numbered procedure. Each direct child is one step.
 * @param props.children The steps.
 */
export const Steps = ({ children }: { children: ReactNode }) => {
  const t = useTranslations("help");
  const steps = Children.toArray(children);
  return (
    <ol className="my-4 flex flex-col gap-3">
      {steps.map((step, index) => (
        <li key={(step as { key?: string }).key ?? index} className="flex flex-col gap-1">
          <span className="text-muted-fg text-xs font-medium">
            {t("step", { n: index + 1, total: steps.length })}
          </span>
          {step}
        </li>
      ))}
    </ol>
  );
};
