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
