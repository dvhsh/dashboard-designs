/**
 * @file client.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The browser side of one upload: ask the server to start it, PUT the bytes with progress (XMLHttpRequest, since fetch reports no upload progress), and turn every failure into a message key.
 * @whererun [CLIENT]
 */

import type { UploadKind } from "@/constants/uploads";
import type { ActionResult } from "@/lib/action";

/** The start action as the browser calls it. */
export type StartUpload = (input: {
  kind: UploadKind;
  name: string;
  size: number;
  type: string;
}) => Promise<ActionResult<{ id: string; url: string }>>;

/** How an upload ended: its id, or a message key (`aborted` when cancelled). */
export type UploadOutcome = { ok: true; id: string } | { ok: false; error: string };

/** Options for {@link uploadFile}. `xhr` is injectable for tests. */
export type UploadOptions = {
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
  xhr?: () => XMLHttpRequest;
};

const STATUS_KEYS: Record<number, string> = {
  413: "errors.uploadTooBig",
  415: "errors.uploadMismatch",
};

/**
 * Uploads one file.
 * @param file The file.
 * @param kind Its kind, which sets the server's limits.
 * @param start The start action.
 * @param options Progress, cancel and the request factory.
 */
export const uploadFile = async (
  file: File,
  kind: UploadKind,
  start: StartUpload,
  { onProgress, signal, xhr = () => new XMLHttpRequest() }: UploadOptions = {},
): Promise<UploadOutcome> => {
  const opened = await start({ kind, name: file.name, size: file.size, type: file.type });
  if (!opened.ok) return { ok: false, error: opened.error.message };
  if (signal?.aborted) return { ok: false, error: "aborted" };
  return new Promise<UploadOutcome>((resolve) => {
    const request = xhr();
    request.open("PUT", opened.data.url);
    request.setRequestHeader("content-type", file.type || "application/octet-stream");
    request.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress?.(event.loaded / event.total);
    };
    request.onload = () =>
      resolve(
        request.status >= 200 && request.status < 300
          ? { ok: true, id: opened.data.id }
          : { ok: false, error: STATUS_KEYS[request.status] ?? "errors.uploadIncomplete" },
      );
    request.onerror = () => resolve({ ok: false, error: "errors.uploadIncomplete" });
    request.onabort = () => resolve({ ok: false, error: "aborted" });
    signal?.addEventListener("abort", () => request.abort(), { once: true });
    request.send(file);
  });
};
