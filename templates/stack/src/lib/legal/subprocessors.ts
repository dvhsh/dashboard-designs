/**
 * @file subprocessors.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The third parties this deployment sends people's data to, worked out from its own config, for the sub-processors page. Add a row when the app adds a service.
 * @whererun [SERVER]
 */

/** One sub-processor. `purpose` and `data` name message keys under legal.subprocessors. */
export type Subprocessor = {
  name: string;
  purpose: "hosting" | "database" | "cache" | "email" | "captcha";
  data: "all" | "sessions" | "emailAddress" | "device";
  link: string;
};

/** The env keys this reads. */
type SubEnv = Partial<
  Record<
    | "RESEND_API_KEY"
    | "CAPTCHA_SITE_KEY"
    | "CAPTCHA_SECRET_KEY"
    | "LEGAL_HOSTING"
    | "DATABASE_URL"
    | "REDIS_URL",
    string
  >
>;

/** A service on another machine: a hostname with a dot that is not this one. */
const remoteHost = (url: string | undefined): string | null => {
  if (!url) return null;
  try {
    const host = new URL(url).hostname;
    return host.includes(".") && !/^(127\.|localhost|host\.docker\.internal)/.test(host)
      ? host
      : null;
  } catch {
    return null; // not a URL: nothing to list
  }
};

/**
 * The sub-processors in use. The host is always listed: on Coolify it is named by
 * LEGAL_HOSTING (`Name|privacy link`), and unnamed until set.
 * @param env The env (only presence of keys and hostnames is read).
 * @param target The deploy target.
 */
export const subprocessors = (env: SubEnv, target: "coolify" | "cloudflare"): Subprocessor[] => {
  const [hostName = "", hostLink = ""] = (env.LEGAL_HOSTING ?? "").split("|");
  const db = remoteHost(env.DATABASE_URL);
  const cache = remoteHost(env.REDIS_URL);
  const rows = [
    target === "cloudflare"
      ? {
          name: "Cloudflare",
          purpose: "hosting",
          data: "all",
          link: "https://www.cloudflare.com/privacypolicy/",
        }
      : { name: hostName.trim(), purpose: "hosting", data: "all", link: hostLink.trim() },
    ...(db ? [{ name: db, purpose: "database", data: "all", link: "" }] : []),
    ...(cache ? [{ name: cache, purpose: "cache", data: "sessions", link: "" }] : []),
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
  // Literals widen inside the conditional spreads; every row above uses the typed keys.
  return rows as Subprocessor[];
};
