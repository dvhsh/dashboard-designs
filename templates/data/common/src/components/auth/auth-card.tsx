/**
 * @file auth-card.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The centred card every signed-out page sits in.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Card } from "@/components/shared/card";
import { Link } from "@/i18n/navigation";
import { Messages } from "@/i18n/provider";

/** A titled card in the middle of the screen. */
export const AuthCard = ({ title, children }: { title: string; children: ReactNode }) => {
  const t = useTranslations("nav");
  return (
    <main id="main" className="flex min-h-svh flex-col items-center justify-center gap-4 p-4">
      <Card className="w-full max-w-sm">
        <h1 className="text-xl font-semibold">{title}</h1>
        <Messages ns={["auth", "account"]}>{children}</Messages>
      </Card>
      <footer className="text-sm">
        <Link href="/accessibility" className="text-muted-fg">
          {t("accessibility")}
        </Link>
      </footer>
    </main>
  );
};
