/**
 * @file callout.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Callout for help pages: an InlineNotice with info as the default tone.
 * @whererun [SHARED]
 */

import type { ReactNode } from "react";
import { InlineNotice } from "@/components/shared/inline-notice";

/**
 * A note beside the text it is about.
 * @param props.tone info (default), warning or danger.
 * @param props.title The point, in one line.
 * @param props.children Detail.
 */
export const Callout = ({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "warning" | "danger";
  title: string;
  children?: ReactNode;
}) => (
  <div className="my-4">
    <InlineNotice tone={tone} title={title}>
      {children}
    </InlineNotice>
  </div>
);
