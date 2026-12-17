/**
 * @file layout.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Dashboard layout: every page in the group sits in the app shell (sidebar, phone menu, skip link).
 * @whererun [SERVER]
 */

import type { ReactNode } from "react";
import { AppShell } from "@/components/shared/app-shell";

/** Wraps dashboard pages in the shell. */
const DashboardLayout = ({ children }: { children: ReactNode }) => <AppShell>{children}</AppShell>;

export default DashboardLayout;
