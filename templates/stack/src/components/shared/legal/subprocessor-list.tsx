/**
 * @file subprocessor-list.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The sub-processors page body: each third party this deployment uses, what for and what data it sees.
 * @whererun [SERVER]
 */

import { getTranslations } from "next-intl/server";
import { TARGET } from "@/constants/target";
import { env } from "@/lib/env";
import { subprocessors } from "@/lib/legal/subprocessors";

/** The list. */
export const SubprocessorList = async () => {
  const t = await getTranslations("legal.subprocessors");
  const list = subprocessors(env, TARGET);
  if (list.length === 0) return <p>{t("none")}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {list.map((s) => (
        <li key={s.name}>
          <a href={s.link} rel="noreferrer" className="font-medium underline">
            {s.name}
          </a>
          {": "}
          {t(`purpose.${s.purpose}` as "purpose.email")} · {t(`data.${s.data}` as "data.all")}
        </li>
      ))}
    </ul>
  );
};
