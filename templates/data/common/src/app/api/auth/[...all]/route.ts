/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description better-auth's endpoints: sign-in, sign-up, sessions, admin and API keys.
 * @whererun [SERVER]
 */

import { getAuth } from "@/lib/auth/auth";

/**
 * Hand the request to better-auth.
 * @param request Incoming request.
 */
const handle = async (request: Request): Promise<Response> => (await getAuth()).handler(request);

export const GET = handle;
export const POST = handle;
