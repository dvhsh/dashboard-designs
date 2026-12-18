/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The accessibility statement: the target, known limitations, how to report a problem, and where to go if no one answers. Public: no sign-in needed.
 * @whererun [SERVER]
 */

import { useFormatter, useTranslations } from "next-intl";
import { A11Y_STATEMENT, contactLine } from "@/constants/a11y";
import { titled } from "@/i18n/metadata";
import { env } from "@/lib/env";

export const generateMetadata = titled("a11y.title");

/** The accessibility statement. */
const AccessibilityPage = () => {
  const t = useTranslations("a11y");
  const format = useFormatter();
  const contact = contactLine(env.A11Y_CONTACT);
  const text = contact.text ?? t("fallback");
  return (
    <main id="main" className="mx-auto flex max-w-prose flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p>{t("aim", { target: A11Y_STATEMENT.target })}</p>
      <h2 className="text-lg font-semibold">{t("limitations")}</h2>
      {A11Y_STATEMENT.limitations.length ? (
        <ul className="list-disc pl-6">
          {A11Y_STATEMENT.limitations.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>{t("none")}</p>
      )}
      <h2 className="text-lg font-semibold">{t("report")}</h2>
      <p>
        {t.rich("tell", {
          contact: () => (contact.href ? <a href={contact.href}>{text}</a> : text),
        })}
      </p>
      <p>{t("escalate")}</p>
      <p className="text-muted-fg text-sm">
        {t("reviewed", {
          date: format.dateTime(new Date(A11Y_STATEMENT.reviewed), {
            dateStyle: "long",
            timeZone: "UTC",
          }),
        })}
      </p>
    </main>
  );
};

export default AccessibilityPage;
