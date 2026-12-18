# Browser QA, 2026-12-18

A first-time-user walk through a generated Postgres app (`e2e-pg` clone), built with `next build` and run with `next start` on port 3417 against a local Postgres 17 database and Redis db 9. Playwright drove Chromium at 1280x800 and at 390x844 (touch). Screenshots live in the session scratch dir `qa-shots/` and are named below.

## Walked

Register first admin, sign out, wrong password, sign in, forgot and reset password (token read from Redis, since production hides mail links), settings (rename, avatar upload, theme, email change, danger zone delete on an invited throwaway account), app invites, workspace create, projects, webhooks (add, test event), notifications (test, bell), records (search, sort, date presets, CSV export, CSV import preview, delete and undo), overview, help index and article transition, the command palette, the shortcut sheet, phone layout (tab bar, layered drawer, undo toast above the tab bar), dark mode, reduced motion, and a keyboard-only tab pass on records and settings.

## Bugs fixed (each with a test that failed first)

1. **No way to sign out.** The current session row said "This device" and offered nothing; no other control signed out. Added `signOut` (forms.ts), `signOutAction` (redirects to sign-in) and a Sign out button on the current device. Test: `forms.db.test.ts` "signing out ends this session and keeps the others".
2. **Raw message keys on the avatar upload** (`inputs.chooseFile`, `inputs.dropHere`; `r-settings.png`). Settings never sent the `inputs` namespace, and upload progress and errors (`uploads.*`) were also missing. `inputs` joins the shell namespaces (now exported as `SHELL` from `src/i18n/messages.ts`), the settings page sends `uploads`. Test: `tests/i18n/messages.shell.test.ts` checks every namespace a shared component reads is sent.
3. **Two fields shared one id.** `Field` used `field-<name>`, so on settings the invite email label pointed at the change-email input: typing an invite address edited your own email and the invite went out unrestricted. Next 16 also keeps visited pages in hidden Activity trees, so ids repeat across routes. `Field` now adds `useId`. Test: `field.test.tsx` "two forms on one page with the same field name label their own inputs".
4. **Signing in again lost the workspace.** A fresh session had no active organization, so projects and webhooks said "Choose or create a workspace first" for a member of Acme (`m-overview.png`, "No workspace"). The session create hook now opens the person's oldest membership. Test: `membership.db.test.ts` "a new sign-in opens a workspace the person belongs to".
5. **New webhook endpoints did not appear** until a manual reload (`s7-webhook.png`); other changes did a full `window.location.reload()`. Now `router.refresh()` after every successful change, and the one-time secret stays shown. Test: `tests/components/webhooks/webhooks-manage.test.tsx`.
6. **Webhooks page blamed the role when no workspace was active** ("Only the workspace's owners and admins manage webhooks", `r-settings_webhooks.png`). `denialKey` keeps the specific reason. Test: `tests/lib/webhooks/denial.test.ts`.
7. **A date filter with no matches said "No records yet"** with no way out (`s9-last7.png`). Records now passes `createdFrom` and `createdTo` as filter keys, so it shows "Clear filters". Test: `records-table.test.tsx`.

Copy fixes without tests: a single-file picker says "or drop it here" (new `inputs.dropItHere`), and files under 1 MB show kilobytes instead of "0 MB" (`s5-avatar-done.png`).

## Visual and copy problems, not fixed (proposed)

- Workspace switcher is a bare native `<select>` with "New workspace" and "Projects" as loose text under it; Projects is not in the main nav or the palette and never shows as current (`s6-ws-settings.png`). Proposal: a real switcher menu, Projects as a nav item.
- "New workspace" opens an inline form in the sidebar that pushes the nav down, with an unstyled Create button and no Cancel (`s6-new-ws-dialog.png`).
- Phone header: the menu button sits lower than the switcher and bell (`m-overview.png`).
- Primary buttons mix widths on one card: Save is auto width, Use this picture and Change email are full width (`r-settings.png`, `r-notifications.png`, `s6-ws-settings.png`).
- Devices list shows the raw user agent and `0000:0000:...` for an unknown IPv6 address (`r-settings_security.png`). Proposal: "Chrome on macOS" and "Unknown IP" for all-zero addresses.
- Invite role select shows raw role ids (`user`, `admin`).
- Webhook signing secret has no Copy button; invites have one (`v-webhooks.png`).
- "Sent to carol@example.com" shows with `MAIL_DISABLED=true`, where nothing was sent.
- Help article morph: mid-transition the title ghost is large and blurred behind the real title (`s10-help-mid.png`). Reduced motion skips it correctly (`rm-help-mid.png`).
- Register page skeleton shows one field while the form has three, so the card jumps (`01-register.png`).
- Records search treats "Invoice 1990" as one phrase, so it finds nothing although "Invoice record 1990" exists.
- Page size buttons (25/50/100/250) have no visible label (the legend is screen-reader only).
- No user identity in the shell: the avatar and name never show outside settings.

## Checked and fine

Wrong password message, reset flow and notice, invite-only register message, account delete (row gone), CSV export (BOM, CRLF, filtered rows), import preview with a per-line problem, delete and undo, palette navigation, `?` sheet, layered drawer with Back, undo toast above the tab bar (toast bottom 771px, tab bar top 800px), dark mode on overview, records, settings, help and sign-in, keyboard order and focus rings on records and settings.

## Not covered

Language switching: the language menu hides the pseudo locale and the app ships English only, so there was nothing to switch to. Passkeys and 2FA were off in this build.

## Notes for other areas

- `templates/data/common/src/components/auth/field.tsx` is not imported anywhere.
- `package.json` runs `next start` while `next.config.ts` sets `output: "standalone"`; Next warns on every start.
- Pages keep `<main id="main">` in hidden Activity trees, so `#main` appears several times in the DOM. The skip link worked in this walk because the visible main came first, but nothing guarantees that order.
- The scratch app has 20 Biome errors that come from the templates as generated (jobs, webhooks tests, bench), the same count in the untouched `e2e-pg`.

## Polish follow-up

The problems listed above as not fixed, fixed in the templates and re-walked on a fresh build (`polish-pg` clone, database `polish_v1`, Redis db 11, `MAIL_DISABLED=true`) at 1280x800 and 390x844. After-screenshots are in the session scratch dir `polish-shots/` (`d-*` desktop, `m-*` phone).

1. **Projects** is a NAV item after Records, so the sidebar, phone drawer and command palette list it and mark it current (`d-projects.png`, `d-palette-projects.png`). It left `PARENT_LINKED`; the bench skips it like Settings (it needs a signed-in user).
2. **Webhook secret** has a Copy button. A new shared `CopyButton` copies and says "Copied" in a toast; `SecretOnce` uses it too (`d-webhook-copy.png`). Test: `webhooks-manage.test.tsx`.
3. **Devices** show "Chrome on macOS" from a small in-house parser (`src/lib/auth/device.ts`), with the raw agent in the tooltip; `::`, `0.0.0.0` and the expanded IPv6 zero show as "Unknown IP" (`d-security-devices.png`). Test: `device.test.ts`.
4. **"Sent to"** shows only when a real mailer took the invite. With the log mailer the panel says email is off and nothing was sent. Test: `sent-note.test.ts`.
5. **Register skeleton** is a `FormSkeleton` with the real fields (name, email, password with its hint, button) at the Input and button heights (`d-register-skeleton.png`).
6. **Records search** matches every word in any order, accents folded: "Invoice 1990" finds "Invoice record 1990" (`d-records-search.png`). Tests: `fold.test.ts`, `records-data.test.ts`.
7. **Help title morph**: `SharedElement` sets the view-transition class `shared-element`, and theme.css keeps both snapshots at their own size, pinned to the group's start corner, so they crossfade while the group moves. No stretched ghost (`d-help-mid-60.png`, `d-help-mid-120.png`).
8. **Phone header**: menu, switcher and bell centres all sit at y=26 (`m-overview.png`).
9. **Workspace switcher** is a button with the workspace name and a chevron that opens a list (check on the active one, New workspace at the foot). Escape returns focus to the button. New workspace opens a dialog with Cancel and Create (`d-switcher-two.png`, `d-new-workspace-dialog.png`, `m-switcher-open.png`).
10. **Identity**: the sidebar and drawer footers show the avatar or initial, the name and email (linked to settings), and Sign out (`m-drawer.png`). `/api/workspaces` now also returns `me`, so the switcher and the account menu share one request. Test: `list.db.test.ts`.
11. **start script**: the stack skill sets the Coolify `start` to copy the static files into `.next/standalone` and run `HOSTNAME=0.0.0.0 node .next/standalone/server.js`, as the Dockerfile does. No standalone warning. `HOSTNAME` is pinned on purpose: with `HOSTNAME=127.0.0.1` and requests for `localhost`, the standalone server treats the proxy's locale rewrite as external, re-runs the proxy on `/en/...`, and every page redirects to itself. The Dockerfile's `0.0.0.0` is safe. The bench still runs `next start`.
12. **`components/auth/field.tsx`** is not in the templates (it was only in the scratch app); deleted from the clone.
13. **Skip link** is a client `SkipLink` that focuses the `<main>` that shows (`src/utils/visible-main.ts`); `Dialog` uses the same helper when focus cannot go back to its opener. Tests: `skip-link.test.tsx`, `visible-main.test.ts`.

Left as is: page size buttons have no visible label, primary button widths still differ per card, invite role select shows raw ids, and the change-email notice still says "links we sent" with mail off.

`bench:a11y`: no findings. `bench:mobile`: all routes pass.
