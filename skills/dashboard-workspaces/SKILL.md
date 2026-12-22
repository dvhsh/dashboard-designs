---
name: dashboard-workspaces
description: Use when a dashboard-designs app is shared by teams, companies or clients - workspaces, organizations, tenants, members with roles, invitations to a workspace, a workspace switcher - or when reviewing data for leaks between tenants. Builds on better-auth's organization plugin. Triggers on "workspace", "organization", "org", "tenant", "multi-tenant", "team", "members", "invite to workspace", "switch workspace", "orgId", "tenant isolation".
---

# Dashboard workspaces

People belong to workspaces, with a role in each (`owner`, `admin` or `member`). One workspace is active per session. Data that belongs to a workspace can only be reached through a repo bound to it, and an architecture rule fails any other path.

## Data that belongs to a workspace

1. Declare the collection with `defineOrgCollection<T & { orgId: string }>(name)` in `src/lib/db/collections/`, and add it to `COLLECTIONS`.
2. Get the workspace with `requireMember(actor, { auth }, roles?)`. It answers `{ orgId, role }`, or throws FORBIDDEN when no workspace is active, the person is not a member (any more), or the role is not allowed.
3. Read and write only through `scopedRepo(db, collection, orgId)`:
   - It puts `orgId` into every filter and every insert, and never takes one from the caller.
   - It answers "not found" for another workspace's ids, on `findById`, `update` and `remove`.
4. The `tenant-scope` rule is structural. A file that imports a workspace collection may not call `repo(` (only `scoped.ts` may), and `defineOrgCollection` lives only in `src/lib/db/collections/`.

`src/lib/projects/projects.ts` and `/projects` are the worked example.

## Pieces

| Piece | Where |
|---|---|
| Workspaces, members, invitations, active workspace | better-auth `organization` plugin in `createAuth` (`invitationExpiresIn` 7 days). Teams are off. |
| `actor.orgId` | `actorFrom` reads `session.activeOrganizationId` |
| Switcher | `WorkspaceSwitcher` in the app shell's `status` slot, a client component that loads `GET /api/workspaces` (`{ workspaces, active }`) after the page shows, so no page render waits on it. Switching reloads, so server pages read the new workspace. **New workspace** creates one and makes it active. |
| Settings | `/settings/workspace`: rename, members and their roles, remove, invite, cancel, leave. The plugin checks each role and refuses to lose the last owner. |
| Invitations | The `workspace-invite` mail links to `/workspace-invite?id=`. `acceptWorkspaceInvite` accepts only for the account the invitation was sent to, then makes the workspace active. |
| Roles | `setMemberRole`: owners and admins manage, only an owner grants or removes ownership, and the last owner stays |
| Invites | `inviteMember`: existing accounts only, because sign-up is invite-only. Invite them to the app first. |
| Account deletion | Refused when others use a workspace the person owns and none of them owns it. A workspace the person was alone in goes, with its data (`purgeWorkspaceData`). |
| Workspace deletion | Deleting a workspace (better-auth's organization delete) runs `purgeWorkspaceData` through `afterDeleteOrganization`: projects, webhook endpoints and their secrets, deliveries and jobs go with it. |

## Rulings

- Personal data (uploads, notifications) stays per person, not per workspace.
- Workspace actions answer one generic "refused" message when the plugin says no. The role check is the plugin's.

## Notes

Had to work around this skill or a template, or the person corrected the result? Record it when the work is done: `${CLAUDE_PLUGIN_ROOT}/references/notes.md`.
