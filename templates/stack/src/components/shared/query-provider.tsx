/**
 * @file query-provider.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Puts the TanStack Query client in context for every client component.
 * @whererun [CLIENT]
 */

"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { getQueryClient } from "@/lib/query/query-client";

/**
 * Provides the browser's one QueryClient.
 * @param props.children The app.
 */
export const QueryProvider = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>
);
