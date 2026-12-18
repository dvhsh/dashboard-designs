/**
 * @file files.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description jsdom has no DataTransfer and only takes a real FileList on a file input. These stand-ins let a component fill a file input the way a browser does, so the form's FormData carries the files.
 * @whererun [SERVER]
 */

/** A list of files that also reads like a FileList. */
const fileList = (files: File[]): FileList =>
  Object.assign([...files], { item: (i: number) => files[i] ?? null }) as unknown as FileList;

/** Installs a minimal DataTransfer and lets `input.files = list` take any list. */
export const stubFiles = (): void => {
  globalThis.DataTransfer = class {
    readonly #files: File[] = [];
    readonly items = { add: (file: File) => this.#files.push(file) };
    get files() {
      return fileList(this.#files);
    }
  } as unknown as typeof DataTransfer;
  Object.defineProperty(HTMLInputElement.prototype, "files", {
    configurable: true,
    get(this: HTMLInputElement & { _files?: FileList }) {
      return this._files ?? fileList([]);
    },
    set(this: HTMLInputElement & { _files?: FileList }, list: FileList) {
      this._files = list;
    },
  });
};

/**
 * Picks files into a file input and fires `change`, as the browser's file dialog does.
 * @param input The file input.
 * @param files What was picked.
 */
export const pick = (input: HTMLInputElement, files: File[]): void => {
  input.files = fileList(files);
  input.dispatchEvent(new Event("change", { bubbles: true }));
};

/**
 * A file of `bytes` bytes.
 * @param name The file name.
 * @param bytes The size.
 * @param type The MIME type.
 */
export const fakeFile = (name: string, bytes: number, type = "text/plain"): File =>
  new File([new Uint8Array(bytes)], name, { type, lastModified: 1 });
