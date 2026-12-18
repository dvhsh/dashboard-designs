/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Any path inside a locale that no page serves: hands it to the locale's not-found page.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";

/** The 404 page sets the title; a catch-all is never indexed. */
export const metadata: Metadata = { robots: { index: false } };

/** Unknown path: the locale's 404. */
const CatchAll = () => notFound();

export default CatchAll;
