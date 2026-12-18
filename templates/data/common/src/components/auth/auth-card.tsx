/**
 * @file auth-card.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The centred card every signed-out page sits in.
 * @whererun [SERVER]
 */

import type { ReactNode } from "react";
import { Card } from "@/components/shared/card";
import { Link } from "@/i18n/navigation";

/** A titled card in the middle of the screen. */
export const AuthCard = ({ title, children }: { title: string; children: ReactNode }) => (
  <main id="main" className="flex min-h-svh flex-col items-center justify-center gap-4 p-4">
    <Card className="w-full max-w-sm">
      <h1 className="text-xl font-semibold">{title}</h1>
      {children}
    </Card>
    <footer className="text-sm">
      <Link href="/accessibility" className="text-muted-fg">
        Accessibility
      </Link>
    </footer>
  </main>
);
