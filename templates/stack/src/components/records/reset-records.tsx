/**
 * @file reset-records.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description "Reset sample data": a large action that cannot be undone, so it opens a DangerDialog and asks the user to type "reset".
 * @whererun [CLIENT]
 */

"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { DangerDialog } from "@/components/shared/danger-dialog";
import { Press } from "@/components/shared/motion/press";
import { useRouter } from "@/i18n/navigation";
import { queryKeys } from "@/lib/query/keys";
import { resetRecordsRequest } from "@/lib/query/records";

/** Button and dialog that restore all sample records. */
export const ResetRecords = () => {
  const t = useTranslations("records.reset");
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const router = useRouter();
  const reset = useMutation({
    mutationFn: resetRecordsRequest,
    // Every row may change, so this is the one write that loads the records again.
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.recordsAll() });
      // The first page is prefetched on the server; refresh it too.
      router.refresh();
    },
  });
  return (
    <>
      <Press
        className="concentric text-danger border px-3 py-1 text-sm"
        onClick={() => setOpen(true)}
      >
        {t("button")}
      </Press>
      <DangerDialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("title")}
        body={t("body")}
        confirmLabel={t("confirm")}
        confirmText={t("confirmWord")}
        successMessage={t("done")}
        onConfirm={() => reset.mutateAsync()}
      />
    </>
  );
};
