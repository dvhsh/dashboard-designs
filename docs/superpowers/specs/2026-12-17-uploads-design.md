# Uploads: design

Date: 2026-12-17 · Branch: `feat/dashboard-uploads` · Tier: data (`templates/data/common`) on the targets' `Storage` · Follows: `2026-12-17-inputs-design.md` · Goal: `docs/superpowers/goal.md` phase 2

## Intent

`FileInput` picks files, but a server action takes 1 MB, and the file shows up only when the form is sent. A dashboard needs real uploads: an avatar, or attachments of a few megabytes, with a progress bar, stored where the app already keeps files, and kept private to the person who uploaded them. Both targets already ship a `Storage`: an R2 binding on Cloudflare, and the disk on Coolify. Uploads build on that.

## Goals

- Each file uploads on its own as soon as it is picked, with a progress bar. The form then submits only the upload ids.
- Limits are set by kind: `avatar` takes PNG, JPEG or WebP up to 2 MB, and `attachment` takes any type up to 10 MB. Both the size and the type are enforced on the server while the bytes stream in, and the server also checks the type against the file's first bytes for images.
- Files are private. Only the uploader or an admin can read a file, which is served with `nosniff`, and every type that isn't an image is served as a download.
- Abandoned uploads are cleaned up. A pending upload older than 1 hour is removed the next time that person starts an upload.
- A sample: a profile picture on `/settings`.

## Non-goals

- Uploading straight from the browser to a bucket with an S3 presigned URL. That would need S3 credentials on both targets and a CORS setup per bucket. Uploads stream through our own route instead. A ruling records this; an app that needs uploads over 100 MB can swap the transport later.
- Resumable or chunked uploads.
- Image resizing. Cloudflare Images already sits in the target, and the skill points to it.
- Public files.

## Anti-goals

- A type check that only reads the `Content-Type` the client claims. A `.png` that is really HTML must not be stored as an image.
- An upload that exceeds its declared size, or that never finishes, and is still marked ready.
- A file id that another signed-in user can guess and read.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | Ticketed `PUT /api/uploads/[id]` that streams into the target's `Storage` | No new credentials, the same code on both targets, and every limit enforced in one place. The bytes pass through the app, which Workers allow up to the plan's body limit (100 MB on free). |
| B | S3 presigned PUT straight to R2 or S3 | The bytes skip the app. It needs S3 keys and bucket CORS, Coolify's disk store has no presign, and the type check would move to a later HEAD request. |
| C | Upload through the server action | A 1 MB default limit and no progress. |

Picked A, on the goal's instruction to use best judgment.

## Design

### Collection (`src/lib/db/collections/uploads.ts`)

```ts
type Upload = {
  id: string;
  userId: string;
  kind: UploadKind;
  name: string;
  type: string;
  size: number;
  key: string;                 // u/<userId>/<id>
  status: "pending" | "ready";
  createdAt: string;
};
```

It has one index, `["userId", "status"]`.

### Limits (`src/constants/uploads.ts`)

`UPLOAD_KINDS = { avatar: { types: ["image/png", "image/jpeg", "image/webp"], maxBytes: 2_000_000 }, attachment: { types: null, maxBytes: 10_000_000 } }`.

`UPLOAD_PENDING_MS = 3_600_000`.

### Server (`src/lib/uploads/`)

- `startUpload({ kind, name, size, type }, actor)`:
  - It checks the kind's limits and the name: at most 200 characters, with no `/` or `\`.
  - It removes this user's expired pending uploads, then inserts a pending upload.
  - It returns `{ id, url: "/api/uploads/<id>" }`.
  - It is exposed as a data-tier `action` with `permission: null`.
- `receiveUpload(upload, request, storage)`:
  - The `Content-Length` must equal `upload.size`.
  - The body streams through a counter that errors past `size` and a sniffer that checks the first bytes against `type` for image kinds. PNG, JPEG and WebP have known signatures.
  - The bytes go to `storage.put(key, stream, { contentType })`.
  - The upload is marked ready only when exactly `size` bytes arrived. Any failure removes the stored object and leaves the upload pending.
- `PUT /api/uploads/[id]` uses `defineRoute({ auth: "user", limit })`. It answers 404 unless the upload is the caller's and pending. Other answers:
  - 413 when the body runs past the declared size.
  - 415 when the image doesn't sniff as its declared type.
  - 410 when the upload has expired.
- `GET /api/uploads/[id]` uses `auth: "user"`:
  - The owner, or an actor who can `admin`, may read it. Anyone else gets 404, never 403.
  - The response carries the stored `Content-Type` and `X-Content-Type-Options: nosniff`.
  - Images are served `inline`. Every other type gets `Content-Disposition: attachment` with an RFC 5987 encoded filename.
  - `Cache-Control: private, max-age=300`.
- `readyUploads(ids, actor, kind)` resolves the ids a form submitted to that actor's ready uploads of that kind. A server action uses it to accept a form.

### Client

- `uploadFile(file, start, opts)` in `src/lib/uploads/client.ts`:
  - It calls `start`, then `XMLHttpRequest` PUT with `upload.onprogress`.
  - It resolves `{ id }` or a message key, and an abort signal cancels it.
  - XHR is used because `fetch` has no upload progress. A ruling records this.
- `UploadField` (`src/components/shared/upload-field.tsx`):
  - It wraps `FileInput` with `name` withheld, so the files themselves are not submitted.
  - Each picked file uploads at once and shows a `<progress>` with its percentage.
  - Each finished upload adds a hidden `name` = id. A failed one shows its message with a **Try again** button.
  - The form's submit waits for nothing. An upload still running when the form is sent is simply not among the ids, and the action's own validation answers.
- `FileInput` gains `submitFiles?: boolean` (default true) and `onChange`, which it already has.

### Sample: profile picture

- `/settings` gets a Profile picture field (`UploadField kind="avatar"`).
- `setAvatarAction` resolves the id with `readyUploads`, then sets better-auth's `user.image` to `/api/uploads/<id>`.
- The settings page shows the current picture with `next/image` `unoptimized` (private, so not optimised), or initials when there is none.

### CSP

Nothing changes: uploads go to `'self'`.

### Messages

- `uploads.json`: progress, failed, tooBig, wrongType, retry, remove.
- `settings.avatar.*`.
- The `errors.*` keys used by the route.

### Tests

- `tests/lib/uploads/start.test.ts`: limits by kind, name rules, and expired pending uploads removed.
- `tests/lib/uploads/receive.test.ts`, using the memory `Storage` and the memory db:
  - The exact size gives ready.
  - A body past the declared size gives 413, nothing stored, still pending.
  - A short body gives an error, nothing stored.
  - HTML declared as PNG gives 415.
  - A JPEG declared as JPEG gives ready.
- `tests/lib/uploads/serve.test.ts`:
  - Another user gets 404, and an admin can read.
  - A non-image is served as an attachment with an encoded filename.
  - `nosniff` is always set.
- `tests/lib/uploads/client.test.ts`, with a fake XHR: progress callbacks, abort, and a failure mapped to a message.
- `tests/components/shared/upload-field.test.tsx`: a finished upload adds a hidden id, and a failure shows Try again.
- The settings avatar action: the id is resolved only when it is the caller's, ready, and an avatar.
- No markup tests.

### Docs

- A new `skills/dashboard-uploads/SKILL.md`.
- `dashboard-inputs` points to it.
- The CHANGELOG, the README, the folder map and a roadmap row.

## Left to the builder

- Whether `receiveUpload` lives in the route file or in lib (lib, for tests, is the default).
- The exact progress UI, as long as it is a native `<progress>` with a label.

## Review

One Opus review of the whole branch, then one fix pass. Each fix has a test that failed first.

Fixed:

- Critical: on Cloudflare every upload failed, because R2 refuses a stream of unknown length. `Storage.put` now takes `size`, and the R2 store wraps the stream in `FixedLengthStream` (`target/cloudflare/tests/lib/storage.test.ts`, plus `receive.db.test.ts` checks the size is passed).
- Two concurrent PUTs to one id could leave a ready upload with no bytes: a failing attempt deleted the shared key. Each attempt now writes its own key, which is set on the row when it finishes (`receive.db.test.ts`).
- Unused files were kept forever, and nothing bounded a person's storage. Finished uploads no form used within a day are now removed with their bytes when the owner next starts one. A saved avatar marks itself used and removes the picture it replaces. A 100 MB per-person quota applies (`start.db.test.ts`, `avatar.db.test.ts`).
- Expired pending uploads were removed without their bytes. Their storage objects now go too (`start.db.test.ts`).
- Minor, fixed: removing a file mid-upload now cancels its PUT, and Try again while an attempt runs starts no second one (`upload-field.test.tsx`). The dead `cache-control` header in `serve.ts` is gone.

Rulings on the rest:

- UploadField list keys can't collide: `FileInput` already lists a file once by name, size and modified time.
- An API key can read its user's uploads but not create them. The skill says so. A key with any scope reads every file of its user, matching how keys act for their owner elsewhere.
- A PUT needs `Content-Length`. XHR always sends one. The skill tells API clients.
- Rendering `user.image` to other people is not part of this phase. Such avatars would 404 for anyone but the owner and admins. Team-visible avatars belong to the orgs phase.

No deferred minors.

