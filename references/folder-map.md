# Folder map

Every dashboard uses `src/`. These are the only entries allowed directly in `src/`:

| Entry                | Holds                                                                                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/`               | Routes, layouts, route handlers, `manifest.ts`, `globals.css`. No business logic. Pages and the root layout live under `app/[locale]/`; route handlers, `global-error.tsx` and `global-not-found.tsx` stay at the top. |
| `components/`        | React components. `ui/` holds shadcn primitives only. `shared/` holds building blocks used by two or more features. Everything else lives in one folder per feature. |
| `lib/`               | Server and shared logic: data access, auth, cache, commands, observability. One folder per concern once it has more than one file.                                   |
| `constants/`         | Plain values: permission maps, cache profiles, shortcuts, route lists. No functions with side effects.                                                               |
| `utils/`             | Small pure helpers with no app knowledge (formatting, parsing).                                                                                                      |
| `hooks/`             | React hooks shared across features. Optional.                                                                                                                        |
| `types/`             | Shared TypeScript types. Optional.                                                                                                                                   |
| `emails/`            | React Email templates, one per file, rendered on the server by `src/lib/mail`. No logic, no client code.                                                             |
| `content/`           | Content compiled at build time. `content/help/` holds the help pages (`.mdx`) and their registry (`dashboard-mdx`). |
| `mdx-components.tsx` | Maps MDX tags to `components/mdx/` (required by `@next/mdx`). |
| `i18n/` | Locales, message loading, the en-XA test language and locale-aware navigation (`dashboard-i18n`). Messages themselves live in `messages/<locale>/` at the project root. |
| `instrumentation.ts` | Next.js instrumentation hook.                                                                                                                                        |
| `proxy.ts`           | Next.js proxy (formerly middleware).                                                                                                                                 |

## Components

| Folder | Holds | May import |
|---|---|---|
| `components/ui/` | Primitives (shadcn). No app knowledge. | `utils`, `constants`, packages |
| `components/shared/` | Building blocks used by two or more areas. Generic names, plain props. | `ui`, `shared`, and anything outside `components/` except `app` |
| `components/<area>/` | One folder per area of the app (`users/`, `billing/`). | `ui`, `shared`, own area |

When a second area needs a component, move it to `shared/` and generalize it (`AvatarCard`, not `UserAvatarCard`).

`components/shared/motion/` holds every motion pattern, and `motion/expressive/` the playful ones, fenced away from data, tables and forms (`dashboard-motion`). `components/motion-gallery/` is the area behind the flagged `/motion` gallery.

`lib/jobs/` and `app/api/cron/jobs/` hold background jobs (`dashboard-jobs`).

`lib/webhooks/` and `app/api/cron/webhooks/` hold outgoing webhooks (`dashboard-webhooks`).

`lib/workspaces/`, `lib/db/scoped.ts` and `components/workspaces/` hold workspaces and tenant scoping (`dashboard-workspaces`).

`lib/notifications/` and `app/api/notifications/` hold the inbox and `notify()` (`dashboard-notifications`).

`lib/uploads/` and `app/api/uploads/[id]/` hold uploads: start, receive, serve and the browser client (`dashboard-uploads`).

`components/shared/inputs/` holds the React Aria inputs: Combobox, MultiSelect, DatePicker, DateRangePicker, FileInput and their field shell (`dashboard-inputs`); nothing else imports `react-aria-components`.

`components/mdx/` holds what help pages render with: headings, code blocks, links, tables, `Callout`, `Kbd` and `Steps` (`dashboard-mdx`).

`docs/a11y/` holds the accessibility conformance report (`acr.md`) and the manual screen-reader script (`manual.md`); `bench/a11y/` holds the a11y bench, its check ids and page probes (`dashboard-a11y`).

`lib/captcha/` holds the captcha providers (Turnstile ships), the registry and the verifier the auth forms call (`dashboard-auth-methods`). Each provider's CSP sources live in `constants/captcha.ts`; the data tier's `constants/csp-extra.ts` replaces the stack's empty one so `security-headers.ts` picks them up.

`lib/setup/` holds the first-run setup steps the overview checklist reads (`dashboard-principles`). The stack has none; a data tier replaces `steps.ts`.

- One component per `.tsx` file, exported or private. The file is named after it: `invite-user-dialog.tsx` exports `InviteUserDialog`.
- Route files (`page`, `layout`, `loading`, `error`, `not-found`, `global-error`, `template`, `default`) declare only their default export and compose imported components.
- Raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<label>`, `<dialog>` appear only in `components/ui/`.
- Components are arrow functions (`const X = () => ...`), enforced by Biome.

## Tests

Tests live in top-level `tests/`, mirroring `src/`. `src/lib/env.ts` is tested by `tests/lib/env.test.ts`. No `*.test.*` or `*.spec.*` file anywhere under `src/`.

- `tests/_helpers/`: setup and shared test utilities.
- `tests/architecture/`: rules as tests (this folder map, headers, dependencies).

## Import direction

`app` may import anything. `components` may import `lib`, `constants`, `utils`, `hooks`, `types`. `lib` never imports from `app` or `components`; it may import `emails` (templates to send). `emails` may import `lib/mail/theme` and `constants`. `utils` and `constants` import nothing from the app.

## Route props

Declare layout and page props locally (`Readonly<{ children: React.ReactNode }>`, a local `PageProps` interface). Next's generated global `LayoutProps` and `PageProps` do not resolve under TypeScript 7.
