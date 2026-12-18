/**
 * @file error.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description 500 inside the app: keeps the layout, reports once, offers Try again and a reference.
 * @whererun [CLIENT]
 */
"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Press } from "@/components/shared/motion/press";
import { sendClientError } from "@/lib/observability/client";

/** Props Next passes to an error boundary. */
export type ErrorPageProps = { error: Error & { digest?: string }; reset: () => void };

/** Shown when a page throws. The layout and navigation stay, so the user can go elsewhere. */
const ErrorPage = ({ error, reset }: ErrorPageProps) => {
  const t = useTranslations("feedback.error");
  useEffect(() => {
    void sendClientError({
      message: error.message || error.name,
      digest: error.digest,
      pathname: location.pathname,
    });
  }, [error]);
  return (
    <main id="main" className="flex flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-semibold">{t("title")}</h1>
      <p className="text-muted-fg max-w-sm">{t("body")}</p>
      {error.digest ? (
        <p className="text-sm">
          {t.rich("reference", { digest: error.digest, code: (c) => <code>{c}</code> })}
        </p>
      ) : null}
      <Press
        onClick={reset}
        className="bg-accent text-accent-fg concentric px-4 py-2 text-sm font-medium"
      >
        {t("retry")}
      </Press>
    </main>
  );
};

export default ErrorPage;
