/**
 * @file permissions.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The permission model: one statement, the roles, and can(), the only check.
 * @whererun [SERVER]
 */

import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements, userAc } from "better-auth/plugins/admin/access";
import type { Actor } from "@/lib/auth/actor";

/**
 * Every resource and its actions. better-auth's admin plugin owns `user` and `session`;
 * add the app's own resources here, then grant them in ROLES.
 */
export const statement = {
  ...defaultStatements,
  apiKey: ["create", "read", "revoke"],
  audit: ["read"],
  invite: ["create", "read", "revoke"],
  metrics: ["read"],
  /** Workers AI routes (Cloudflare target). */
  ai: ["use"],
} as const;

type Statement = typeof statement;

/** A permission, written `resource:action`, e.g. `"audit:read"`. */
export type Permission = {
  [R in keyof Statement]: `${R & string}:${Statement[R][number]}`;
}[keyof Statement];

/** The access controller better-auth's admin plugin is configured with. */
export const ac = createAccessControl(statement);

/** Roles by name. A user's `role` may list several, comma-separated. */
export const ROLES = {
  user: ac.newRole({
    ...userAc.statements,
    apiKey: ["create", "read", "revoke"],
    ai: ["use"],
  }),
  admin: ac.newRole({
    ...adminAc.statements,
    apiKey: ["create", "read", "revoke"],
    audit: ["read"],
    invite: ["create", "read", "revoke"],
    metrics: ["read"],
    ai: ["use"],
  }),
};

const split = (permission: Permission): [string, string] => {
  const at = permission.indexOf(":");
  return [permission.slice(0, at), permission.slice(at + 1)];
};

/**
 * May this actor do this? The one check behind actions, routes, commands and MCP tools.
 * The system can do anything; a user, what any of their roles allows; an API key, what it lists
 * and its owner's roles still allow.
 * @param actor The caller, or null when nobody is signed in.
 * @param permission The permission needed.
 */
export const can = (actor: Actor | null, permission: Permission): boolean => {
  if (!actor) return false;
  if (actor.kind === "system") return true;
  const [resource, action] = split(permission);
  if (actor.kind === "apiKey" && !actor.permissions[resource]?.includes(action)) return false;
  return actor.role.split(",").some((name) => {
    const role = ROLES[name.trim() as keyof typeof ROLES];
    return role?.authorize({ [resource]: [action] }).success ?? false;
  });
};

/**
 * Can this actor hand every one of these permissions to a key? Nobody grants what they lack.
 * @param actor The key's creator.
 * @param permissions What the key would hold.
 */
export const grantable = (actor: Actor, permissions: Permission[]): boolean =>
  permissions.every((permission) => can(actor, permission));

/**
 * Group permissions the way better-auth stores them on a key.
 * @param permissions `resource:action` list.
 */
export const toStatements = (permissions: Permission[]): Record<string, string[]> => {
  const out: Record<string, string[]> = {};
  for (const permission of permissions) {
    const [resource, action] = split(permission);
    out[resource] = [...(out[resource] ?? []), action];
  }
  return out;
};

/** Every permission the statement defines, `resource:action`. */
export const ALL_PERMISSIONS: Permission[] = Object.entries(statement).flatMap(
  ([resource, actions]) => actions.map((action) => `${resource}:${action}` as Permission),
);

/**
 * The permissions this actor holds: what the security page offers for a new key.
 * @param actor The signed-in user.
 */
export const heldPermissions = (actor: Actor): Permission[] =>
  ALL_PERMISSIONS.filter((permission) => can(actor, permission));
