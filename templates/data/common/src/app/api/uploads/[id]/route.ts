/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One upload: PUT sends its bytes (the owner, once, exactly the declared size), GET reads it (the owner or an admin).
 * @whererun [SERVER]
 */

import { getDb } from "@/lib/db";
import { defineRoute } from "@/lib/http/define-route";
import { storage } from "@/lib/storage";
import { receiveUpload } from "@/lib/uploads/receive";
import { serveUpload } from "@/lib/uploads/serve";

const idOf = (params: Record<string, string | string[]>): string => String(params.id ?? "");

/** Receives the bytes; answers the upload's id and status. */
export const PUT = defineRoute(
  { auth: "user", name: "uploads.put", limit: { scope: "uploads", limit: 30, windowSeconds: 60 } },
  async ({ request, actor, params }) => {
    const upload = await receiveUpload(idOf(params), request, actor as NonNullable<typeof actor>, {
      db: await getDb(),
      storage,
    });
    return { id: upload.id, status: upload.status };
  },
);

/** Reads the file: the owner or an admin. */
export const GET = defineRoute({ auth: "user", name: "uploads.get" }, async ({ actor, params }) =>
  serveUpload(idOf(params), actor as NonNullable<typeof actor>, { db: await getDb(), storage }),
);
