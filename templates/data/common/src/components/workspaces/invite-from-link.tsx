/**
 * @file invite-from-link.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reads the invitation id from the link and shows the accept button.
 * @whererun [SERVER]
 */

import { AcceptInvite } from "@/components/workspaces/accept-invite";

/** The accept part of /workspace-invite. */
export const InviteFromLink = async ({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) => {
  const { id } = await searchParams;
  return <AcceptInvite id={String(id ?? "")} />;
};
