/**
 * @file actor.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Who is acting on a request: a signed-in user, an API key or the system.
 * @whererun [SERVER]
 */

/**
 * The caller of an action or route. `kind` matches the audit log's `actorKind`, and `id`
 * is what the audit log records.
 */
export type Actor =
  | {
      kind: "user";
      id: string;
      role: string;
      /** The TOTP policy wants this account to set up TOTP first: only /setup-2fa lets it in. */
      needsTotp?: true;
      /** The session's active workspace, if any. Membership is checked by requireMember. */
      orgId?: string | null;
    }
  | {
      kind: "apiKey";
      id: string;
      /** The user who created the key. */
      userId: string;
      /** The owner's role now, so a key never outlives its owner's rights. */
      role: string;
      /** Resource to actions, as stored on the key. */
      permissions: Record<string, string[]>;
    }
  | { kind: "system"; id: null };
