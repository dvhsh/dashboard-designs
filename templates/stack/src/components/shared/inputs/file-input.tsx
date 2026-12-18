/**
 * @file file-input.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Picks files with a button or by dropping them, lists them with remove buttons, and refuses files over `maxBytes` or outside `accept` while keeping the rest. The kept files sit in a real named file input, so the form submits them; before hydration that input is the visible picker.
 * @whererun [CLIENT]
 */

"use client";

import { useFormatter } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Button, DropZone, FileTrigger } from "react-aria-components";
import { accepts } from "@/components/shared/inputs/accepts";
import type { ShellProps } from "@/components/shared/inputs/input-item";
import { useShownError } from "@/components/shared/inputs/use-shown-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useText } from "@/i18n/use-text";
import { announce } from "@/lib/feedback/announce";

/** Props for {@link FileInput}. */
export type FileInputProps = ShellProps & {
  name: string;
  accept?: string;
  multiple?: boolean;
  maxBytes?: number;
  onChange?: (files: File[]) => void;
  /** Off when something else sends the files (an upload field): the form then carries none. */
  submitFiles?: boolean;
};

const same = (a: File, b: File) =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

/**
 * A file input inside the field's label, hint and error.
 * @param props See {@link FileInputProps}.
 */
export const FileInput = ({
  name,
  label,
  hint,
  error,
  attempt,
  accept,
  multiple = false,
  maxBytes,
  onChange,
  submitFiles = true,
}: FileInputProps) => {
  const text = useText();
  const format = useFormatter();
  const id = useId();
  const named = useRef<HTMLInputElement>(null);
  const [hydrated, setHydrated] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [touched, setTouched] = useState(false);
  const [refused, setRefused] = useState<string[]>([]);
  const { shown, edit } = useShownError(error, attempt);

  // A file picked in the plain input before hydration joins the list, through the same checks.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once, at hydration.
  useEffect(() => {
    setHydrated(true);
    const early = [...(named.current?.files ?? [])];
    if (early.length > 0) add(early);
  }, []);

  // Keep the named input's files equal to the list, once the list has been changed here.
  useEffect(() => {
    if (!touched || !named.current) return;
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    named.current.files = transfer.files;
  }, [files, touched]);

  // Under a megabyte, kilobytes: a small file reads "12 kB", not "0 MB".
  const size = (bytes: number) =>
    bytes < 1_000_000
      ? format.number(Math.max(1, Math.round(bytes / 1000)), { style: "unit", unit: "kilobyte" })
      : format.number(bytes / 1_000_000, {
          style: "unit",
          unit: "megabyte",
          maximumFractionDigits: 1,
        });

  const add = (picked: File[]) => {
    const problems: string[] = [];
    const ok = picked.filter((file) => {
      if (!accepts(file, accept)) {
        problems.push(text("inputs.fileWrongType", { name: file.name }));
        return false;
      }
      if (maxBytes !== undefined && file.size > maxBytes) {
        problems.push(text("inputs.fileTooBig", { name: file.name, max: size(maxBytes) }));
        return false;
      }
      return true;
    });
    const base = multiple ? files : [];
    const next = [...base, ...ok.filter((f) => !base.some((g) => same(f, g)))].slice(
      0,
      multiple ? undefined : 1,
    );
    setRefused(problems);
    if (problems.length > 0) announce(problems.join(" "));
    edit();
    setTouched(true);
    setFiles(next);
    onChange?.(next);
  };

  const remove = (file: File) => {
    const next = files.filter((f) => f !== file);
    setTouched(true);
    setFiles(next);
    onChange?.(next);
  };

  const note = shown ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={hydrated ? `${id}-pick` : `${id}-named`}>{label}</Label>
      <Input
        ref={named}
        id={`${id}-named`}
        type="file"
        name={submitFiles ? name : undefined}
        accept={accept}
        multiple={multiple}
        hidden={hydrated}
        aria-describedby={note}
      />
      {hydrated ? (
        <DropZone
          onDrop={async (event) => {
            const dropped = await Promise.all(
              event.items.flatMap((item) => (item.kind === "file" ? [item.getFile()] : [])),
            );
            add(dropped);
          }}
          className="rounded-3 data-[drop-target]:border-accent flex flex-wrap items-center gap-2 border border-dashed p-3"
        >
          <FileTrigger
            acceptedFileTypes={accept?.split(",").map((a) => a.trim())}
            allowsMultiple={multiple}
            onSelect={(list) => add(list ? [...list] : [])}
          >
            <Button
              id={`${id}-pick`}
              aria-describedby={note}
              className="rounded-2 bg-surface-2 px-3 py-1 font-medium"
            >
              {text(multiple ? "inputs.chooseFiles" : "inputs.chooseFile")}
            </Button>
          </FileTrigger>
          <span className="text-muted-fg text-sm">
            {text(multiple ? "inputs.dropHere" : "inputs.dropItHere")}
          </span>
        </DropZone>
      ) : null}
      {files.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {files.map((file) => (
            <li
              key={`${file.name}-${file.size}-${file.lastModified}`}
              className="flex items-center gap-2 text-sm"
            >
              <span className="truncate">{file.name}</span>
              <span className="text-muted-fg tabular-nums">{size(file.size)}</span>
              <Button
                aria-label={text("inputs.removeFile", { name: file.name })}
                onPress={() => remove(file)}
                className="text-muted-fg ms-auto"
              >
                ×
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {refused.map((problem, i) => (
        // Two refused files can share a name and a reason.
        // biome-ignore lint/suspicious/noArrayIndexKey: the list is replaced whole, never reordered.
        <p key={i} className="text-danger text-sm">
          {problem}
        </p>
      ))}
      {shown ? (
        <p id={`${id}-error`} className="text-danger text-sm">
          {text(shown)}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-muted-fg text-sm">
          {text(hint)}
        </p>
      ) : null}
    </div>
  );
};
