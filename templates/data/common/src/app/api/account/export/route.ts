/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description "Download my data": the caller's data as a JSON file.
 * @whererun [SERVER]
 */

import { collectAccountData } from "@/lib/account/export";
import { getAuth } from "@/lib/auth/auth";
import { getDb } from "@/lib/db";
import { defineRoute } from "@/lib/http/define-route";

/** A download, a few times an hour at most. */
export const GET = defineRoute(
  {
    auth: "user",
    name: "account.export",
    limit: { scope: "account-export", limit: 5, windowSeconds: 3600 },
  },
  async ({ request }) => {
    const data = await collectAccountData({
      auth: await getAuth(),
      db: await getDb(),
      headers: request.headers,
    });
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="my-data-${data.exportedAt.slice(0, 10)}.json"`,
      },
    });
  },
);
