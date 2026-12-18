/**
 * @file providers.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Every captcha service the app knows, by CAPTCHA_PROVIDER value.
 * @whererun [SHARED]
 */

import type { CaptchaProvider } from "./provider";
import { turnstile } from "./turnstile";

export const CAPTCHA_PROVIDERS: Record<string, CaptchaProvider> = { turnstile };
