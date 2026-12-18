/**
 * @file invites.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Who may make an account: the first person (admin), invite holders, or anyone when
 * OPEN_SIGNUP is on. Invites are one-time links whose token is stored only as a hash.
 * @whererun [SERVER]
 */

import { INVITE_TOKEN_BYTES, INVITE_TTL_MS, OPEN_SIGNUP } from "@/constants/auth";
import type { Actor } from "@/lib/auth/actor";
import type { Auth } from "@/lib/auth/auth";
import { issueEnrolment } from "@/lib/auth/passkeys";
import { can, ROLES } from "@/lib/auth/permissions";
import { recordAudit } from "@/lib/db/collections/audit-log";
import { type Invite, inviteClaims, invites } from "@/lib/db/collections/invites";
import type { Db } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import { notify } from "@/lib/notifications/notify";
import { reportError } from "@/lib/observability/report-error";

/** What the invite functions need. `now` and `openSignup` are for tests. */
export type InviteDeps = { db: Db; now?: () => Date };

/** What registration needs. */
export type RegisterDeps = InviteDeps & { auth: Auth; openSignup?: boolean };

/** How the register page behaves right now. */
export type SignupMode = "bootstrap" | "open" | "invite";

const BOOTSTRAP = "bootstrap";
const CLOSED = "account.errors.inviteOnly";
const INVALID = "account.errors.inviteInvalid";

const toBase64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");

/**
 * SHA-256 of a token, base64url. What the invites table stores in place of the token.
 * @param token The token from the link.
 */
export const hashToken = async (token: string): Promise<string> =>
  toBase64Url(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))),
  );

const isRole = (role: string): role is keyof typeof ROLES => Object.hasOwn(ROLES, role);

const require = (actor: Actor, permission: "invite:create" | "invite:read" | "invite:revoke") => {
  if (actor.kind !== "user" || !can(actor, permission)) throw new AppError("FORBIDDEN");
  return actor;
};

const isLive = (invite: Invite, now: Date): boolean =>
  !invite.usedAt && !invite.revokedAt && new Date(invite.expiresAt) > now;

/**
 * Make an invite. The token is returned once and never stored.
 * @param actor An admin.
 * @param input The role to grant and, optionally, the only email that may use it.
 * @param deps Database and clock.
 */
export const createInvite = async (
  actor: Actor,
  { role, email }: { role: string; email?: string | null },
  { db, now = () => new Date() }: InviteDeps,
): Promise<{ id: string; token: string; expiresAt: string }> => {
  const user = require(actor, "invite:create");
  if (!isRole(role)) throw new AppError("VALIDATION", `Unknown role: ${role}`);
  const token = toBase64Url(crypto.getRandomValues(new Uint8Array(INVITE_TOKEN_BYTES)));
  const at = now();
  const invite = await db.repo(invites).insert({
    tokenHash: await hashToken(token),
    email: email ? email.trim().toLowerCase() : null,
    role,
    createdBy: user.id,
    createdAt: at.toISOString(),
    expiresAt: new Date(at.getTime() + INVITE_TTL_MS).toISOString(),
    usedAt: null,
    usedBy: null,
    revokedAt: null,
  });
  await recordAudit(db, {
    actorKind: "user",
    actorId: user.id,
    action: "invite.create",
    targetType: "invite",
    targetId: invite.id,
    after: { role, email: invite.email },
  });
  return { id: invite.id, token, expiresAt: invite.expiresAt };
};

/**
 * Invites not yet used, revoked or expired, newest first.
 * @param actor An admin.
 * @param deps Database and clock.
 */
export const listInvites = async (
  actor: Actor,
  { db, now = () => new Date() }: InviteDeps,
): Promise<Invite[]> => {
  require(actor, "invite:read");
  const at = now();
  const pending: Invite[] = [];
  let after: string | undefined;
  do {
    const page = await db.repo(invites).findMany({ order: "desc", after, limit: 200 });
    pending.push(...page.items.filter((invite) => isLive(invite, at)));
    after = page.next ?? undefined;
  } while (after);
  return pending;
};

/**
 * Stop an invite from working.
 * @param actor An admin.
 * @param id The invite's id.
 * @param deps Database and clock.
 */
export const revokeInvite = async (
  actor: Actor,
  id: string,
  { db, now = () => new Date() }: InviteDeps,
): Promise<void> => {
  const user = require(actor, "invite:revoke");
  const revoked = await db.repo(invites).update(id, { revokedAt: now().toISOString() });
  if (!revoked) throw new AppError("NOT_FOUND");
  await recordAudit(db, {
    actorKind: "user",
    actorId: user.id,
    action: "invite.revoke",
    targetType: "invite",
    targetId: id,
  });
};

/**
 * The live invite a token opens, or null. For the invite page; registration checks again.
 * @param token The token from the link.
 * @param deps Database and clock.
 */
export const checkInvite = async (
  token: string,
  { db, now = () => new Date() }: InviteDeps,
): Promise<Invite | null> => {
  if (!token) return null;
  const invite = await db.repo(invites).findOne({ tokenHash: await hashToken(token) });
  return invite && isLive(invite, now()) ? invite : null;
};

const userCount = async (auth: Auth): Promise<number> =>
  (await auth.$context).internalAdapter.countTotalUsers();

/**
 * How the register page should behave: first account, open sign-up, or invite only.
 * @param deps Auth, database and the sign-up switch.
 */
export const signupMode = async ({
  auth,
  openSignup = OPEN_SIGNUP,
}: RegisterDeps): Promise<SignupMode> => {
  if ((await userCount(auth)) === 0) return "bootstrap";
  return openSignup ? "open" : "invite";
};

/** What a person types to make an account. No password when SIGN_IN.password is off. */
export type Registration = { name: string; email: string; password?: string; token?: string };

const claim = async (db: Db, key: string, now: Date): Promise<string | null> => {
  try {
    return (await db.repo(inviteClaims).insert({ key, at: now.toISOString() })).id;
  } catch (error) {
    if (error instanceof AppError && error.code === "CONFLICT") return null;
    throw error;
  }
};

/** True when sign-in waits for a confirmed email (REQUIRE_EMAIL_VERIFICATION). */
const verifying = (auth: Auth): boolean =>
  Boolean(auth.options.emailAndPassword?.requireEmailVerification);

/** False when SIGN_IN.password is off: accounts are made without one and enrol a passkey. */
const passwords = (auth: Auth): boolean => Boolean(auth.options.emailAndPassword?.enabled);

const createAccount = async (
  auth: Auth,
  { name, email, password }: Registration,
  role: string,
  verified = false,
): Promise<string> => {
  if (passwords(auth) && !password) throw new AppError("VALIDATION", "account.errors.needPassword");
  try {
    const made = await auth.api.createUser({
      body: {
        name,
        email: email.trim().toLowerCase(),
        ...(passwords(auth) ? { password } : {}),
        role: role as "user",
        ...(verified ? { data: { emailVerified: true } } : {}),
      },
    });
    return made.user.id;
  } catch (error) {
    if ((error as { body?: { code?: string } }).body?.code?.startsWith("USER_ALREADY_EXISTS"))
      throw new AppError("CONFLICT", "account.errors.emailTaken");
    throw error;
  }
};

/**
 * A new account, and whether it must confirm its email before signing in. `enrol` (passwords
 * off) is a one-time token the browser registers the account's first passkey with.
 */
export type Registered = { userId: string; role: string; verify: boolean; enrol?: string };

/**
 * With verification on, mail a link to a new account. The first admin is created confirmed
 * (one write, see createAccount), so it never needs a link.
 */
const afterCreate = async (
  { auth, db }: { auth: Auth; db: Db },
  { userId, role, email }: { userId: string; role: string; email: string },
  trusted: boolean,
): Promise<Registered> => {
  const enrol = passwords(auth) ? undefined : await issueEnrolment(userId, "signup", { db, auth });
  const made = { userId, role, ...(enrol ? { enrol } : {}) };
  if (!verifying(auth) || trusted) return { ...made, verify: false };
  await auth.api.sendVerificationEmail({
    body: { email: email.trim().toLowerCase(), callbackURL: "/overview" },
  });
  return { ...made, verify: true };
};

/**
 * Make an account. With a token, the invite's role (used once); with no users yet, admin
 * (claimed once, so two racing first sign-ups make one admin); with open sign-up, user.
 * @param input Name, email, password and an optional invite token.
 * @param deps Auth, database, clock and the sign-up switch.
 * @throws AppError FORBIDDEN when sign-up is closed or the invite is not valid; CONFLICT when the
 * email already has an account.
 */
export const registerAccount = async (
  input: Registration,
  deps: RegisterDeps,
): Promise<Registered> => {
  const { auth, db, now = () => new Date(), openSignup = OPEN_SIGNUP } = deps;
  const at = now();
  if (input.token) {
    const invite = await checkInvite(input.token, { db, now });
    if (!invite) throw new AppError("FORBIDDEN", INVALID);
    if (invite.email && invite.email !== input.email.trim().toLowerCase())
      throw new AppError("FORBIDDEN", "account.errors.inviteOtherEmail");
    const claimId = await claim(db, invite.id, at);
    if (!claimId) throw new AppError("FORBIDDEN", INVALID);
    let userId: string;
    try {
      userId = await createAccount(auth, input, invite.role);
    } catch (error) {
      await db.repo(inviteClaims).remove(claimId);
      throw error;
    }
    await db.repo(invites).update(invite.id, { usedAt: at.toISOString(), usedBy: userId });
    await recordAudit(db, {
      actorKind: "user",
      actorId: userId,
      action: "invite.redeem",
      targetType: "invite",
      targetId: invite.id,
      after: { role: invite.role },
    });
    // The inviter hearing about it is a side effect: it must never fail a sign-up that worked.
    await notify(
      {
        userId: invite.createdBy,
        kind: "invite",
        text: `notifications.text.inviteAccepted?${new URLSearchParams({ email: input.email.trim().toLowerCase() })}`,
        href: "/settings",
      },
      { db, now },
    ).catch((error: unknown) =>
      reportError("warn", error, { area: "notifications", step: "invite" }),
    );
    return afterCreate({ auth, db }, { userId, role: invite.role, email: input.email }, false);
  }
  if ((await userCount(auth)) === 0) {
    const claimId = await claim(db, BOOTSTRAP, at);
    if (claimId) {
      let userId: string;
      try {
        userId = await createAccount(auth, input, "admin", verifying(auth));
      } catch (error) {
        await db.repo(inviteClaims).remove(claimId);
        throw error;
      }
      return afterCreate({ auth, db }, { userId, role: "admin", email: input.email }, true);
    }
  }
  if (!openSignup) throw new AppError("FORBIDDEN", CLOSED);
  const userId = await createAccount(auth, input, "user");
  return afterCreate({ auth, db }, { userId, role: "user", email: input.email }, false);
};
