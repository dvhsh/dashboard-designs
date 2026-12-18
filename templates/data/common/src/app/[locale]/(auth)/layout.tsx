/**
 * @file layout.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The auth pages' layout: hands the captcha config to their forms. The site key is
 *   read when the page renders, so set CAPTCHA_* for the build as well as the server.
 * @whererun [SERVER]
 */

import type { ReactNode } from "react";
import { CaptchaScope } from "@/components/auth/captcha-scope";
import { captchaConfig } from "@/lib/captcha/config";

/** Wraps every auth page. */
const AuthLayout = ({ children }: { children: ReactNode }) => (
  <CaptchaScope config={captchaConfig()}>{children}</CaptchaScope>
);

export default AuthLayout;
