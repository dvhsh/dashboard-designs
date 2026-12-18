/**
 * @file report-form.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The overview's sample form: one of each React Aria input, posted to a server action. On an error the form refills from what it sent; on success a notice repeats what the server read.
 * @whererun [CLIENT]
 */

"use client";

import { getLocalTimeZone, today } from "@internationalized/date";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useState } from "react";
import { Card } from "@/components/shared/card";
import { InlineNotice } from "@/components/shared/inline-notice";
import { Combobox } from "@/components/shared/inputs/combobox";
import { DatePicker } from "@/components/shared/inputs/date-picker";
import { FileInput } from "@/components/shared/inputs/file-input";
import { MultiSelect } from "@/components/shared/inputs/multi-select";
import { Press } from "@/components/shared/motion/press";
import { Input } from "@/components/ui/input";
import {
  REPORT_MAX_BYTES,
  REPORT_MAX_TAGS,
  REPORT_OWNERS,
  REPORT_TAGS,
  type ReportState,
} from "@/lib/sample/report";
import { reportAction } from "./report-action";

/** The report card. */
export const ReportForm = () => {
  const t = useTranslations("overview.report");
  const [state, action, pending] = useActionState(reportAction, {} as ReportState);
  const owners = REPORT_OWNERS.map((o) => ({ id: o.id, label: o.label }));
  const tags = REPORT_TAGS.map((id) => ({ id, label: t(`tagNames.${id}`) }));
  const values = state.ok ? undefined : state.values;
  // The browser's date, so "today" is the person's day, not the server's UTC one. Set after
  // hydration so the server's HTML and the first client render agree.
  const [localToday, setLocalToday] = useState("");
  useEffect(() => setLocalToday(today(getLocalTimeZone()).toString()), []);
  const owner = owners.find((o) => o.id === state.values?.owner)?.label ?? "";

  return (
    <Card>
      <h2 className="font-semibold">{t("title")}</h2>
      {state.ok && state.values ? (
        <InlineNotice tone="info" title={t("sent")} live>
          {t("sentBody", { owner, due: state.values.due, files: state.files ?? 0 })}
        </InlineNotice>
      ) : null}
      {/* A new state remounts the fields, so their defaults come from what was sent. */}
      <form key={JSON.stringify(state)} action={action} className="flex flex-col gap-4">
        <Input type="hidden" name="today" value={localToday} />
        <Combobox
          name="owner"
          label={t("owner")}
          hint={t("ownerHint")}
          items={owners}
          defaultValue={values?.owner || undefined}
          error={state.fields?.owner}
          attempt={state}
        />
        <MultiSelect
          name="tags"
          label={t("tags")}
          hint={t("tagsHint")}
          items={tags}
          max={REPORT_MAX_TAGS}
          defaultValue={values?.tags}
          error={state.fields?.tags}
          attempt={state}
        />
        <DatePicker
          name="due"
          label={t("due")}
          defaultValue={values?.due || undefined}
          error={state.fields?.due}
          attempt={state}
        />
        <FileInput
          name="attachments"
          label={t("attachments")}
          hint={t("attachmentsHint")}
          multiple
          maxBytes={REPORT_MAX_BYTES}
          error={state.fields?.attachments}
          attempt={state}
        />
        <Press
          type="submit"
          aria-busy={pending || undefined}
          className="bg-accent text-accent-fg concentric self-start px-4 py-2 font-medium"
        >
          {t("submit")}
        </Press>
      </form>
    </Card>
  );
};
