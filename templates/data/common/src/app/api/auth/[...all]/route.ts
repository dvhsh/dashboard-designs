/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description better-auth's endpoints: sign-in, sign-up, sessions, admin and API key reads (writes go through keys.ts).
 * @whererun [SERVER]
 */

import { authRoute } from "@/lib/auth/auth";

const handle = authRoute();

export const GET = handle;
export const POST = handle;
