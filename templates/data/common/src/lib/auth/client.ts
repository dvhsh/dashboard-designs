/**
 * @file client.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The browser side of passkeys: better-auth's client with only the passkey plugin.
 * Every other auth step is a server action. The only file that imports better-auth's browser
 * client (`auth-client-imports`).
 * @whererun [CLIENT]
 */

import { passkeyClient } from "@better-auth/passkey/client";
import { createAuthClient } from "better-auth/client";

const client = createAuthClient({ plugins: [passkeyClient()] });

/** What a ceremony reports back: nothing on success, or a sentence to show. */
export type PasskeyOutcome = { error?: string };

type ClientError = { code?: string; message?: string } | null | undefined;

/**
 * A sentence for a failed passkey ceremony. Cancelling is not an error worth shouting about.
 * @param error better-auth's error object, or null on success.
 */
export const passkeyMessage = (error: ClientError): string | undefined => {
  if (!error) return undefined;
  switch (error.code) {
    case "AUTH_CANCELLED":
    case "ERROR_CEREMONY_ABORTED":
      return "Passkey cancelled. Try again when you are ready.";
    case "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED":
      return "This device already has a passkey for this account.";
    default:
      return "That passkey did not work. Try again, or use another one.";
  }
};

/**
 * Sign in with a passkey. With `autoFill`, waits for the browser's autofill suggestion instead
 * of opening a prompt (conditional UI); call it once on page load.
 * @param autoFill Use conditional UI.
 */
export const signInWithPasskey = async (autoFill = false): Promise<PasskeyOutcome> => {
  const result = await client.signIn.passkey({ autoFill });
  return { error: passkeyMessage(result?.error) };
};

/**
 * Register a passkey. Signed in: for that account. Signed out: `context` is an enrol token from
 * sign-up or a recovery link; `signIn` also signs the account in (not while its email waits for
 * confirmation).
 * @param options The enrol token, whether to sign in after, and an optional label.
 */
export const addPasskey = async ({
  context,
  signIn = false,
  name,
}: {
  context?: string;
  signIn?: boolean;
  name?: string;
} = {}): Promise<PasskeyOutcome> => {
  const result = await client.passkey.addPasskey({
    ...(name ? { name } : {}),
    ...(context ? { context } : {}),
    ...(context && signIn ? { createSession: true } : {}),
  });
  return { error: passkeyMessage(result?.error) };
};

/** Whether the browser can offer passkeys in autofill. */
export const autofillReady = async (): Promise<boolean> =>
  typeof window !== "undefined" &&
  typeof PublicKeyCredential !== "undefined" &&
  typeof PublicKeyCredential.isConditionalMediationAvailable === "function" &&
  (await PublicKeyCredential.isConditionalMediationAvailable());
