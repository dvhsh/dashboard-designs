/**
 * @file consent-controls.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Change a cookie choice: analytics on or off, saved at once.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { saveConsent } from "@/components/shared/legal/cookie-banner";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { announce } from "@/lib/feedback/announce";
import { mayMeasure } from "@/lib/legal/consent";

/** The analytics switch. */
export const ConsentControls = () => {
  const t = useTranslations("legal.controls");
  const [analytics, setAnalytics] = useState(false);
  useEffect(() => setAnalytics(mayMeasure(true, document.cookie)), []);
  return (
    <div className="flex items-center gap-2">
      <Checkbox
        id="consent-analytics"
        checked={analytics}
        onChange={(e) => {
          setAnalytics(e.target.checked);
          saveConsent({ analytics: e.target.checked });
          announce(t("saved"));
        }}
      />
      <Label htmlFor="consent-analytics">{t("analytics")}</Label>
    </div>
  );
};
