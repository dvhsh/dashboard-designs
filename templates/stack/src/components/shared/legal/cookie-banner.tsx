/**
 * @file cookie-banner.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The cookie consent banner: shown until the person chooses Essential only or Accept analytics. Essential cookies need no consent; analytics waits for it. Rendered only in legal mode.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Press } from "@/components/shared/motion/press";
import { Surface } from "@/components/shared/surface";
import { Link } from "@/i18n/navigation";
import {
  CONSENT_COOKIE,
  CONSENT_MAX_AGE,
  type Consent,
  consentValue,
  readConsent,
} from "@/lib/legal/consent";

/**
 * Stores a choice for a year, readable by the page (the banner sets it), Lax and, on https, Secure.
 * @param choice The choice.
 */
export const saveConsent = (choice: Consent): void => {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  // biome-ignore lint/suspicious/noDocumentCookie: one first-party cookie, set where the choice is made.
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(consentValue(choice))}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
};

/** The banner. */
export const CookieBanner = () => {
  const t = useTranslations("legal.banner");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // Shown only when no choice was made: a garbled cookie counts as none.
    setOpen(readConsent(document.cookie) === null);
  }, []);
  if (!open) return null;
  const choose = (analytics: boolean) => {
    saveConsent({ analytics });
    setOpen(false);
  };
  return (
    <section aria-label={t("label")} className="fixed inset-x-0 bottom-0 z-40 p-3">
      <Surface level={3} className="frame mx-auto flex max-w-3xl flex-col gap-3 p-4 text-sm">
        <p>
          {t("text")}{" "}
          <Link href="/legal/cookies" className="underline">
            {t("more")}
          </Link>
        </p>
        <div className="flex flex-wrap gap-2">
          <Press className="concentric border px-3 py-1" onClick={() => choose(false)}>
            {t("essential")}
          </Press>
          <Press className="concentric border px-3 py-1" onClick={() => choose(true)}>
            {t("accept")}
          </Press>
        </div>
      </Surface>
    </section>
  );
};
