/**
 * @file lazy-report-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The report form loaded on its own, after the page: it brings React Aria and the date library, which the rest of the overview does not need.
 * @whererun [CLIENT]
 */

"use client";

import dynamic from "next/dynamic";
import { CardSkeleton } from "@/components/shared/card-skeleton";

/** The report form, split from the overview's first load. */
export const LazyReportForm = dynamic(() => import("./report-form").then((m) => m.ReportForm), {
  ssr: false,
  loading: () => <CardSkeleton />,
});
