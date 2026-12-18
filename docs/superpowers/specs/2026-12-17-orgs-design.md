# Workspaces (orgs and teams): design

Date: 2026-12-17 · Branch: `feat/dashboard-orgs` · Tier: data, plus one stack architecture rule · Goal: `docs/superpowers/goal.md` phase 6

## Intent

Most real dashboards are shared: a company, a team or a client each get a workspace, and their data must never show up in another's. People belong to several workspaces, with a role in each, and switch between them. The hard part is not the screens. It is making sure no query ever forgets which workspace it serves.

## Goals

- **Workspaces through better-auth's `organization` plugin** (part of `better-auth`, so no new dependency). It covers:
  - workspaces, members with `owner`, `admin` or `member` roles, and invitations by email
  - the active workspace stored on the session
- **A switcher** in the app shell's `status` slot, next to the bell. It lists the person's workspaces, switches the active one, and offers **New workspace**.
- **`/settings/workspace`** for the active workspace:
  - rename it (owner or admin)
  - list members and change a role (owner or admin)
  - remove a member, never the last owner
  - invite by email with a role, see and cancel pending invitations
  - leave the workspace
- **`/workspace-invite?id=`** accepts or declines an invitation, for a signed-in person whose email matches.
- **Tenant scoping that cannot be forgotten:**
  - A collection that belongs to a workspace is declared with `defineOrgCollection` and has an `orgId`.
  - It is read and written only through `scopedRepo(db, collection, orgId)`. `scopedRepo` puts `orgId` into every filter and every insert, and answers "not found" for another workspace's rows.
  - The new stack architecture rule `tenant-scope` fails any `db.repo(x)` on an org collection outside `src/lib/db/scoped.ts`.
- **A sample:** `projects`, an org collection, shown on `/projects`. It lists and creates projects in the active workspace, which needs membership.

## Non-goals

- Per-workspace billing, SSO or domains. Teams inside a workspace (the plugin's `teams` stays off).
- Moving the existing per-person data (uploads, notifications) into workspaces. It stays personal.

## Anti-goals

- **One workspace's rows visible from another**, through a forged id, a stale active workspace, or a query someone wrote by hand.
- **A workspace left without an owner.**
- **An invitation accepted by an account that isn't its addressee.**

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | better-auth `organization` plus our `scopedRepo` and an architecture rule | Members, roles, invitations and the active workspace are already solved and tested upstream, on every database. Scoping is one wrapper, and the rule enforces it. |
| B | Our own `workspaces` and `members` collections | Full control. Duplicates the plugin, including its invitation flow and session field. |
| C | Row-level security in Postgres | Strong, but Postgres only. D1 and Mongo have no such thing. |

## Design

- **`createAuth` options:**
  - `organization({ ac, roles: { owner, admin, member }, invitationExpiresIn: 7 days, sendInvitationEmail })`
  - The invitation mail is a new `workspace-invite` template linking to `/workspace-invite?id=`.
  - The client gets `organizationClient()`.
- **Actor:** `actorFrom` adds `orgId: session.session.activeOrganizationId ?? null` to user actors.
- **`src/lib/workspaces/membership.ts`:** `requireMember(actor, { auth }, roles?)` returns `{ orgId, role }`. It throws FORBIDDEN without an active workspace or membership, or when the role is not allowed. It reads the member row by `organizationId` and `userId`.
- **`src/lib/db/types.ts`:** `defineOrgCollection<T extends Doc & { orgId: string }>(name, indexes)` marks `scope: "org"` and adds an `orgId` index.
- **`src/lib/db/scoped.ts`:** `scopedRepo(db, c, orgId)` has the same `Repo` shape:
  - `findById`, `update` and `remove` check `orgId`.
  - `findOne` and `findMany` add `orgId` to `where`.
  - `insert` sets `orgId`, and a caller's own `orgId` cannot override it.
- **Projects:** `projects: { id, orgId, name, createdBy, createdAt }`. `listProjects(actor, deps)` and `createProject(actor, name, deps)` both need membership, and creating needs no special role.
- **Rule `tenant-scope`** (stack `tests/architecture/rules/tenant.ts`):
  - It reads `src/lib/db/collections/*.ts` for `defineOrgCollection` exports.
  - It flags `.repo(<name>` in any other file than `src/lib/db/scoped.ts`.
  - It is a no-op in stack-only apps.
- **UI:**
  - `WorkspaceSwitcher` is a native `<select>` plus **New workspace**, using the plugin client's `organization.list`, `setActive` and `create`. After a switch it does a full reload, so server-rendered pages read the new active workspace.
  - `/settings/workspace` has the members table, the invite form and pending invites.
  - `/workspace-invite` and `/projects`.
  - `PARENT_LINKED` gains `/projects` (switcher), `/settings/workspace` (settings body) and `/workspace-invite` (the mail).
- **Account deletion:** an owner who still owns a workspace with other members is refused: "Hand over or delete your workspaces first." Their memberships go through the plugin's own cleanup.

## Tests

- `tests/lib/db/scoped.db.test.ts`:
  - Another workspace's id gives null from `findById`, and `update` and `remove` change nothing.
  - `findMany` returns only this workspace's rows.
  - `insert` forces `orgId`.
- `tests/lib/workspaces/membership.db.test.ts`:
  - A non-member, or no active workspace, gives FORBIDDEN.
  - A member passes.
  - Role limits hold.
- `tests/lib/projects/projects.db.test.ts`: two workspaces, each sees only its own projects, and switching the active workspace switches the list.
- `tests/lib/auth/*`: an invitation is accepted only by its addressee's account. The last owner cannot be removed (plugin behaviour, pinned by a test).
- Stack architecture rule: a fixture file with `db.repo(projects)` fails, through the real rule run against the template tree.
- No markup tests.

## Review

One Opus review of the whole branch, then one fix pass. Each fix has a test that failed first.

Fixed:

- Role changes went straight to the plugin. An admin could make themselves owner, and the last owner could step down. `setMemberRole` now lets only an owner touch ownership, and keeps the last owner (`roles.db.test.ts`).
- The `tenant-scope` rule matched identifiers, so an alias or a renamed import slipped past. It is structural now:
  - A file that imports a workspace collection may not call `repo(` at all, except `scoped.ts`.
  - `defineOrgCollection` may only appear in `src/lib/db/collections/`.

  A planted alias leak (`import { projects as p }`, then `db.repo(c)`) now fails the rule.
- Account deletion left memberships behind and orphaned workspaces. A workspace the person was alone in now goes with its invitations and every workspace row (`purgeWorkspaceData`). Their memberships go too. The owner guard now refuses only when others use the workspace and none of them owns it, so an owner with a co-owner may leave (`delete.db.test.ts`).
- An invitation to an address with no account was a dead end, because sign-up is invite-only. Inviting such an address is now refused with a message saying how to invite them to the app first (`invites.db.test.ts`).
- Minor, fixed:
  - A stale active workspace no longer shows as active.
  - The switcher shows a failed switch instead of reloading.
  - Project creation hides raw errors.
  - Projects list newest first at the database.
  - Each person may create 10 workspaces at most (`organizationLimit`).

Rulings on the rest:

- The switcher fetches twice per request because the shell renders the status slot for phone and desktop. That is two cheap reads.
- The invite mail uses the inviter's language. The inviter's name is escaped and only ever shown as text.
- Default plugin roles are used, and no browser client plugin is needed. The spec's mention of `ac` and `organizationClient` is superseded.
- API keys have no workspace (`orgId` null), so `requireMember` refuses them.

No deferred minors.

