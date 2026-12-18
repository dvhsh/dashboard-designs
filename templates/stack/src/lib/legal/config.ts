/**
 * @file config.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description SaaS legal mode: off unless LEGAL=true. Its facts (company, contacts, age floor, refunds, effective date) come only from the env, so no template ever invents them.
 * @whererun [SHARED]
 */

/** The env keys legal mode reads. */
export type LegalEnv = {
  LEGAL?: boolean;
  LEGAL_COMPANY?: string;
  LEGAL_CONTACT?: string;
  LEGAL_ADDRESS?: string;
  LEGAL_DMCA_CONTACT?: string;
  LEGAL_MIN_AGE?: number;
  LEGAL_REFUNDS?: boolean;
  LEGAL_REFUND_DAYS?: number;
  LEGAL_VERSION?: string;
};

/** Legal mode, filled in. */
export type LegalConfig = {
  company: string;
  contact: string;
  dmcaContact: string;
  address: string | null;
  minAge: number;
  refunds: boolean;
  /** Days after a charge in which a refund is promised. */
  refundDays: number;
  /** The current terms' effective date, `YYYY-MM-DD`; a new one asks everyone to accept again. */
  version: string;
};

/** Pages legal mode serves under /legal/. */
export const LEGAL_SLUGS = [
  "terms",
  "privacy",
  "cookies",
  "dmca",
  "subprocessors",
  "refunds",
] as const;

/** One legal page. */
export type LegalSlug = (typeof LEGAL_SLUGS)[number];

/**
 * Legal mode's config, or null when it is off.
 * @param env The validated env.
 * @throws Error naming LEGAL_COMPANY or LEGAL_CONTACT when legal mode is on without them.
 */
export const legalConfig = (env: LegalEnv): LegalConfig | null => {
  if (!env.LEGAL) return null;
  const missing = (["LEGAL_COMPANY", "LEGAL_CONTACT"] as const).filter((k) => !env[k]);
  if (missing.length > 0) throw new Error(`LEGAL=true needs ${missing.join(" and ")}`);
  return {
    company: env.LEGAL_COMPANY as string,
    contact: env.LEGAL_CONTACT as string,
    dmcaContact: env.LEGAL_DMCA_CONTACT ?? (env.LEGAL_CONTACT as string),
    address: env.LEGAL_ADDRESS ?? null,
    minAge: env.LEGAL_MIN_AGE ?? 13,
    refunds: env.LEGAL_REFUNDS ?? false,
    refundDays: env.LEGAL_REFUND_DAYS ?? 14,
    version: env.LEGAL_VERSION ?? "2026-01-01",
  };
};

/**
 * Which legal page a slug shows, or null for a 404.
 * @param slug From the URL.
 * @param config Legal mode, or null when off.
 */
export const legalPage = (slug: string, config: LegalConfig | null): LegalSlug | null => {
  if (!config || !(LEGAL_SLUGS as readonly string[]).includes(slug)) return null;
  if (slug === "refunds" && !config.refunds) return null;
  return slug as LegalSlug;
};
