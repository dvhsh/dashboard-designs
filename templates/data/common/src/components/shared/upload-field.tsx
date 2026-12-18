/**
 * @file upload-field.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A file field that uploads each file the moment it is picked, with a progress bar, and puts only the finished uploads' ids in the form. A failed file says why and can be sent again.
 * @whererun [CLIENT]
 */

"use client";

import { useRef, useState } from "react";
import { FileInput } from "@/components/shared/inputs/file-input";
import { Press } from "@/components/shared/motion/press";
import { Input } from "@/components/ui/input";
import { UPLOAD_KINDS, type UploadKind } from "@/constants/uploads";
import { useText } from "@/i18n/use-text";
import { type StartUpload, type UploadOutcome, uploadFile } from "@/lib/uploads/client";

/** Props for {@link UploadField}. `start` is the server action; `upload` is injectable for tests. */
export type UploadFieldProps = {
  name: string;
  label: string;
  kind: UploadKind;
  start: StartUpload;
  hint?: string;
  error?: string;
  attempt?: unknown;
  multiple?: boolean;
  upload?: (
    file: File,
    onProgress: (fraction: number) => void,
    signal: AbortSignal,
  ) => Promise<UploadOutcome>;
};

type Item = { file: File; progress: number; id?: string; error?: string };

/**
 * An upload field.
 * @param props See {@link UploadFieldProps}.
 */
export const UploadField = ({
  name,
  label,
  kind,
  start,
  hint,
  error,
  attempt,
  multiple = false,
  upload,
}: UploadFieldProps) => {
  const text = useText();
  const [items, setItems] = useState<Item[]>([]);
  const live = useRef(new Set<File>());
  // One running attempt per file, so it can be cancelled and never doubled.
  const running = useRef(new Map<File, AbortController>());
  const rules = UPLOAD_KINDS[kind];

  const patch = (file: File, change: Partial<Item>) =>
    setItems((all) => all.map((i) => (i.file === file ? { ...i, ...change } : i)));

  const send = async (file: File) => {
    if (running.current.has(file)) return;
    const controller = new AbortController();
    running.current.set(file, controller);
    patch(file, { progress: 0, error: undefined, id: undefined });
    const onProgress = (fraction: number) => patch(file, { progress: fraction });
    const outcome = await (upload
      ? upload(file, onProgress, controller.signal)
      : uploadFile(file, kind, start, { onProgress, signal: controller.signal }));
    running.current.delete(file);
    // A file removed while it uploaded is gone: drop its answer.
    if (!live.current.has(file)) return;
    patch(file, outcome.ok ? { id: outcome.id, progress: 1 } : { error: outcome.error });
  };

  const onChange = (files: File[]) => {
    const added = files.filter((f) => !live.current.has(f));
    live.current = new Set(files);
    for (const [file, controller] of running.current)
      if (!live.current.has(file)) {
        controller.abort();
        running.current.delete(file);
      }
    setItems((all) => [
      ...all.filter((i) => live.current.has(i.file)),
      ...added.map((file) => ({ file, progress: 0 })),
    ]);
    for (const file of added) void send(file);
  };

  return (
    <div className="flex flex-col gap-2">
      <FileInput
        name={name}
        label={label}
        hint={hint}
        error={error}
        attempt={attempt}
        multiple={multiple}
        accept={rules.types?.join(",")}
        maxBytes={rules.maxBytes}
        submitFiles={false}
        onChange={onChange}
      />
      {items.map((item) => (
        <div
          key={`${item.file.name}-${item.file.size}-${item.file.lastModified}`}
          className="flex flex-col gap-1 text-sm"
        >
          {item.error ? (
            <p className="text-danger flex items-center gap-2">
              {text("uploads.failed", { name: item.file.name, reason: text(item.error) })}
              <Press className="concentric border px-2 py-px" onClick={() => void send(item.file)}>
                {text("uploads.retry")}
              </Press>
            </p>
          ) : item.id ? (
            <p className="text-muted-fg">{text("uploads.done", { name: item.file.name })}</p>
          ) : (
            <div className="flex items-center gap-2">
              <progress
                max={1}
                value={item.progress}
                aria-label={text("uploads.progressLabel", { name: item.file.name })}
                className="w-full"
              />
              <span className="tabular-nums" aria-hidden="true">
                {Math.round(item.progress * 100)}%
              </span>
            </div>
          )}
          {item.id ? <Input type="hidden" name={name} value={item.id} /> : null}
        </div>
      ))}
    </div>
  );
};
