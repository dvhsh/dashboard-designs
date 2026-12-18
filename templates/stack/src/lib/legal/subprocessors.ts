/**
 * @file subprocessors.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The third parties this deployment sends people's data to, worked out from its own config, for the sub-processors page. Add a row when the app adds a service.
 * @whererun [SERVER]
 */

/** One sub-processor. `purpose` and `data` are message keys under legal.subprocessors. */
export type Subprocessor = { name: string; purpose: string; data: string; link: string };

/**
 * The sub-processors in use.
 * @param env The env (only presence of keys is read).
 * @param target The deploy target.
 */
export const subprocessors = (
  env: Partial<Record<"RESEND_API_KEY" | "CAPTCHA_SITE_KEY" | "CAPTCHA_SECRET_KEY", string>>,
  target: "coolify" | "cloudflare",
): Subprocessor[] => [
  ...(target === "cloudflare"
    ? [
        {
          name: "Cloudflare",
          purpose: "hosting",
          data: "all",
          link: "https://www.cloudflare.com/privacypolicy/",
        },
      ]
    : []),
  ...(env.RESEND_API_KEY
    ? [
        {
          name: "Resend",
          purpose: "email",
          data: "emailAddress",
          link: "https://resend.com/legal/privacy-policy",
        },
      ]
    : []),
  ...(env.CAPTCHA_SITE_KEY && env.CAPTCHA_SECRET_KEY
    ? [
        {
          name: "Cloudflare Turnstile",
          purpose: "captcha",
          data: "device",
          link: "https://www.cloudflare.com/turnstile-privacy-policy/",
        },
      ]
    : []),
];
