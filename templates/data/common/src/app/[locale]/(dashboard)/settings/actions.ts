/**
 * @file actions.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Server actions behind the settings and security pages.
 * @whererun [SERVER]
 */
"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { currentLocale } from "@/i18n/current-locale";
import { localeRedirect } from "@/i18n/redirect";
import { localePath } from "@/i18n/routing";
import { deleteAccountForm } from "@/lib/account/delete";
import { changeEmailForm } from "@/lib/account/email";
import { action } from "@/lib/action";
import { getAuth } from "@/lib/auth/auth";
import {
  changePasswordForm,
  confirmTotpForm,
  disableTotpForm,
  enableTotpForm,
  type FormState,
  regenerateBackupCodesForm,
  renameForm,
  revokeSession,
  signOut,
} from "@/lib/auth/forms";
import { createInvite, revokeInvite } from "@/lib/auth/invites";
import { createServiceKey, revokeServiceKey } from "@/lib/auth/keys";
import { removePasskey, renamePasskey } from "@/lib/auth/passkeys";
import { ALL_PERMISSIONS, type Permission } from "@/lib/auth/permissions";
import { formDeps } from "@/lib/auth/request-deps";
import { actorFrom } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { getMailer } from "@/lib/mail";
import { inviteMail } from "@/lib/mail/messages";
import { sendMail } from "@/lib/mail/send";
import { mailLang } from "@/lib/mail/text";
import { storage } from "@/lib/storage";
import { setAvatar } from "@/lib/uploads/avatar";

/** Rename the signed-in user. */
export const renameAction = async (_: FormState, form: FormData): Promise<FormState> =>
  renameForm(form, await formDeps());

/** Change the password; other sessions are signed out. */
/** Sets the profile picture from a finished avatar upload. */
export const setAvatarAction = async (_: FormState, form: FormData): Promise<FormState> => {
  const auth = await getAuth();
  const requestHeaders = await headers();
  const actor = await actorFrom(requestHeaders, auth);
  if (actor?.kind !== "user") return { error: "errors.UNAUTHORIZED" };
  return setAvatar(form, actor, {
    db: await getDb(),
    storage,
    setImage: async (image) => {
      await auth.api.updateUser({ body: { image }, headers: requestHeaders });
    },
  });
};

export const changePasswordAction = async (_: FormState, form: FormData): Promise<FormState> =>
  changePasswordForm(form, await formDeps());

/** Start TOTP setup: the QR URI and backup codes. Also open to an account /setup-2fa holds. */
export const enableTotpAction = async (_: FormState, form: FormData): Promise<FormState> =>
  enableTotpForm(form, await formDeps());

/** Confirm a code from the app; TOTP is on from here. */
export const confirmTotpAction = async (_: FormState, form: FormData): Promise<FormState> =>
  confirmTotpForm(form, await formDeps());

/** Turn TOTP off (refused while the policy requires it). */
export const disableTotpAction = async (_: FormState, form: FormData): Promise<FormState> =>
  disableTotpForm(form, await formDeps());

/** New backup codes; the old ones stop working. */
export const regenerateBackupCodesAction = async (
  _: FormState,
  form: FormData,
): Promise<FormState> => regenerateBackupCodesForm(form, await formDeps());

const id = z.object({ id: z.string().min(1) });

const revokeSessionActionRun = action({ input: id, permission: null }, async ({ id: sessionId }) =>
  revokeSession(sessionId, await formDeps()),
);

const newKey = z.object({
  name: z.string().trim().min(1, "account.errors.nameKey").max(64),
  permissions: z.array(z.enum(ALL_PERMISSIONS as [Permission, ...Permission[]])),
});

const createKeyActionRun = action(
  { input: newKey, permission: "apiKey:create" },
  async (data, actor) =>
    createServiceKey(actor, data, { auth: await getAuth(), db: await getDb() }),
);

const revokeKeyActionRun = action(
  { input: id, permission: "apiKey:revoke" },
  async ({ id: keyId }, actor) =>
    revokeServiceKey(actor, keyId, { auth: await getAuth(), db: await getDb() }),
);

const newInvite = z.object({
  role: z.string().min(1),
  email: z.union([z.literal(""), z.string().trim().email("account.errors.enterEmail")]).optional(),
  /** Email the link when the invite names an address. */
  send: z.boolean().default(false),
});

/** What the panel shows about the email (a message key, with `to`), or null when none was asked for. */
const sentNote = (
  to: string | null,
  send: boolean,
  ok: boolean,
): { key: "account.notices.sentTo" | "account.notices.mailFailed"; to: string } | null => {
  if (!send || !to) return null;
  // A timeout does not stop the provider, so a "failed" email may still arrive.
  return { key: ok ? "account.notices.sentTo" : "account.notices.mailFailed", to };
};

const createInviteActionRun = action(
  { input: newInvite, permission: "invite:create" },
  async ({ role, email, send }, actor) => {
    const db = await getDb();
    const to = email || null;
    const invite = await createInvite(actor, { role, email: to }, { db });
    // The invite opens in the inviter's language: the link, and the email.
    const lang = await mailLang(await currentLocale());
    const link = new URL(
      localePath(lang.locale, `/invite?token=${encodeURIComponent(invite.token)}`),
      env.APP_URL,
    ).toString();
    let ok = false;
    if (send && to && actor.kind === "user") {
      const auth = await getAuth();
      const inviter = await (await auth.$context).internalAdapter.findUserById(actor.id);
      ok = await sendMail(
        inviteMail(
          to,
          {
            url: link,
            inviter: inviter?.name || lang.t("invite.anAdmin"),
            expiresAt: invite.expiresAt,
          },
          lang,
        ),
        { mailer: getMailer(), db },
      );
    }
    return { link, expiresAt: invite.expiresAt, sent: sentNote(to, send, ok) };
  },
);

const revokeInviteActionRun = action(
  { input: id, permission: "invite:revoke" },
  async ({ id: inviteId }, actor) => revokeInvite(actor, inviteId, { db: await getDb() }),
);

/** Sign out one of the user's other sessions. */
export const revokeSessionAction = async (raw: unknown) => revokeSessionActionRun(raw);

/** Sign out of this device, then go to the sign-in page. */
export const signOutAction = async (): Promise<never> => {
  await signOut({ auth: await getAuth(), headers: await headers() });
  return localeRedirect("/sign-in");
};

/** Make an API key. The secret is returned once, here, and never again. */
export const createKeyAction = async (raw: unknown) => createKeyActionRun(raw);

/** Turn an API key off. */
export const revokeKeyAction = async (raw: unknown) => revokeKeyActionRun(raw);

/** Make an invite; returns the one-time link to copy, and emails it when asked. */
export const createInviteAction = async (raw: unknown) => createInviteActionRun(raw);

/** Stop an invite from working. */
export const revokeInviteAction = async (raw: unknown) => revokeInviteActionRun(raw);

const renamed = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "account.errors.namePasskey").max(64),
});

const renamePasskeyActionRun = action(
  { input: renamed, permission: null },
  async ({ id: key, name }, actor) =>
    renamePasskey(actor, key, name, { auth: await getAuth(), db: await getDb() }),
);

const removePasskeyActionRun = action({ input: id, permission: null }, async ({ id: key }, actor) =>
  removePasskey(actor, key, { auth: await getAuth(), db: await getDb() }),
);

/** Rename one of the user's passkeys. */
export const renamePasskeyAction = async (raw: unknown) => renamePasskeyActionRun(raw);

/** Remove one of the user's passkeys, unless it is their last way in. */
export const removePasskeyAction = async (raw: unknown) => removePasskeyActionRun(raw);

/** Starts an email change for the caller. */
export const changeEmailAction = async (_: FormState, form: FormData): Promise<FormState> =>
  changeEmailForm(form, { auth: await getAuth(), headers: await headers() });

/** Deletes the caller's account. */
export const deleteAccountAction = async (form: FormData): Promise<FormState> =>
  deleteAccountForm(form, { auth: await getAuth(), headers: await headers() });
