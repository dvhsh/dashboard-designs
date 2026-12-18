/**
 * @file captcha-scope.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Hands the captcha config, read on the server, to every form under the auth pages.
 * @whererun [CLIENT]
 */
"use client";

import { createContext, type ReactNode } from "react";
import type { CaptchaConfig } from "@/lib/captcha/config";

/** The widget's config, or null when captcha is off. */
export const CaptchaContext = createContext<CaptchaConfig | null>(null);

/** Puts `config` in reach of every <Captcha /> below it. */
export const CaptchaScope = ({
  config,
  children,
}: {
  config: CaptchaConfig | null;
  children: ReactNode;
}) => <CaptchaContext value={config}>{children}</CaptchaContext>;
