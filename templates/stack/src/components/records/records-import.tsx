/**
 * @file records-import.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Import records from a CSV file: the browser reads and checks it first and shows the good rows and every problem by line, and only Import sends the good rows to the server.
 * @whererun [CLIENT]
 */

"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { FileInput } from "@/components/shared/inputs/file-input";
import { Press } from "@/components/shared/motion/press";
import { Dialog } from "@/components/ui/dialog";
import { useText } from "@/i18n/use-text";
import { type CheckedRows, checkRows } from "@/lib/csv/check";
import { CsvError, parseCsv } from "@/lib/csv/parse";
import { announce } from "@/lib/feedback/announce";
import { queryKeys } from "@/lib/query/keys";
import type { ImportedRecord } from "@/lib/sample/record-schema";
import type { ImportResult } from "@/lib/sample/records-import";

/** The largest file read, in bytes. */
const MAX_FILE_BYTES = 1_000_000;

/** Rows shown in the preview. */
const PREVIEW_ROWS = 20;

/** Props: the import action, and what to do once rows are in (default: reload the list). */
export type RecordsImportProps = {
  importAction: (rows: ImportedRecord[]) => Promise<ImportResult>;
  onDone?: () => void;
};

/** The Import CSV button and its dialog. */
export const RecordsImport = ({ importAction, onDone }: RecordsImportProps) => {
  const t = useTranslations("records.import");
  const client = useQueryClient();
  const text = useText();
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState<CheckedRows<ImportedRecord> | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setOpen(false);
    setChecked(null);
    setProblem(null);
  };

  const read = async (files: File[]) => {
    setChecked(null);
    setProblem(null);
    const [file] = files;
    if (!file) return;
    try {
      // Loaded on first use: the schema brings zod, which stays out of the page's first load.
      const { MAX_IMPORT_ROWS, RECORD_IMPORT_SCHEMA } = await import("@/lib/sample/record-schema");
      setChecked(
        checkRows(parseCsv(await file.text(), { maxRows: MAX_IMPORT_ROWS }), RECORD_IMPORT_SCHEMA),
      );
    } catch (error) {
      if (!(error instanceof CsvError)) throw error;
      // Parsed on the main thread: fine up to MAX_FILE_BYTES; a bigger cap wants a worker.
      setProblem(
        error.message === "errors.csvTooManyRows"
          ? t("tooMany")
          : t("parseError", { line: error.line }),
      );
    }
  };

  const run = async () => {
    if (!checked) return;
    setBusy(true);
    const result = await importAction(checked.good);
    setBusy(false);
    if (!result.ok) {
      setProblem(t(result.error));
      return;
    }
    announce(t("done", { count: result.added }));
    close();
    if (onDone) onDone();
    else void client.invalidateQueries({ queryKey: queryKeys.recordsAll() });
  };

  return (
    <>
      <Press className="concentric border px-3 py-1 text-sm" onClick={() => setOpen(true)}>
        {t("open")}
      </Press>
      <Dialog open={open} onClose={close} title={t("title")} description={t("description")}>
        <div className="flex flex-col gap-3">
          <FileInput
            name="csv"
            label={t("file")}
            accept=".csv,text/csv"
            maxBytes={MAX_FILE_BYTES}
            submitFiles={false}
            onChange={(files) => void read(files)}
          />
          {problem ? <p className="text-danger text-sm">{problem}</p> : null}
          {checked?.missing.length ? (
            <p className="text-danger text-sm">
              {t("missing", { fields: checked.missing.join(", ") })}
            </p>
          ) : null}
          {checked?.duplicate.length ? (
            <p className="text-danger text-sm">
              {t("duplicate", { fields: checked.duplicate.join(", ") })}
            </p>
          ) : null}
          {checked && !checked.missing.length && !checked.duplicate.length ? (
            <>
              <p className="text-sm">
                {t("summary", { good: checked.good.length, bad: checked.bad.length })}
              </p>
              {checked.bad.length > 0 ? (
                <ul className="text-danger flex flex-col gap-1 text-sm">
                  {checked.bad.map((b) => (
                    <li key={`${b.line}-${b.field}`}>
                      {t("problem", { ...b, message: text(b.message) })}
                    </li>
                  ))}
                </ul>
              ) : null}
              <ul className="text-muted-fg flex flex-col gap-1 text-sm">
                {checked.good.slice(0, PREVIEW_ROWS).map((r, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a fixed preview, never reordered.
                  <li key={i} className="tabular-nums">
                    {r.title} · {r.kind} · {r.amount}
                  </li>
                ))}
              </ul>
              {checked.good.length > 0 ? (
                <Press
                  className="bg-accent text-accent-fg concentric self-start px-4 py-2 font-medium"
                  aria-busy={busy || undefined}
                  disabled={busy}
                  onClick={() => void run()}
                >
                  {t("run", { count: checked.good.length })}
                </Press>
              ) : null}
            </>
          ) : null}
        </div>
      </Dialog>
    </>
  );
};
