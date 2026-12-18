/**
 * @file layout.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The root layout for every page: html in the page's locale, metadata from messages, and the app-wide providers. English is served unprefixed; other locales under their prefix.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { type ReactNode, Suspense } from "react";
import { AnnouncerRegion } from "@/components/shared/announcer-region";
import { CommandActionsProvider } from "@/components/shared/command-actions-provider";
import { LazyCommandPalette } from "@/components/shared/lazy-command-palette";
import { CookieBanner } from "@/components/shared/legal/cookie-banner";
import { MotionProvider } from "@/components/shared/motion/motion-provider";
import { RouteProgress } from "@/components/shared/motion/route-progress";
import { Toaster } from "@/components/shared/motion/toaster";
import { QueryProvider } from "@/components/shared/query-provider";
import ServiceWorkerRegister from "@/components/shared/service-worker-register";
import { ShortcutSheet } from "@/components/shared/shortcut-sheet";
import { ThemeScript } from "@/components/shared/theme-script";
import WebVitalsReporter from "@/components/shared/web-vitals-reporter";
import { Messages } from "@/i18n/provider";
import { dirOf, routing } from "@/i18n/routing";
import { env } from "@/lib/env";
import { legalConfig } from "@/lib/legal/config";
import { body } from "../fonts";
import "../globals.css";

/** What Next passes the root layout. Declared here: Next's generated LayoutProps does not resolve under TypeScript 7. */
type Props = { children: ReactNode; params: Promise<{ locale: string }> };

/** Every served locale is built ahead; others 404. */
export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));

/**
 * Site metadata in the page's locale.
 * @param props.params The route params.
 */
export const generateMetadata = async ({ params }: Omit<Props, "children">): Promise<Metadata> => {
  const { locale } = await params;
  const t = await getTranslations({
    locale: hasLocale(routing.locales, locale) ? locale : "en",
    namespace: "common",
  });
  return {
    metadataBase: new URL(env.APP_URL),
    title: { default: t("appName"), template: `%s · ${t("appName")}` },
    description: t("appDescription"),
  };
};

/**
 * Root layout: html shell, global styles and providers for every page.
 * @param props.children The page.
 * @param props.params The route params, with the locale.
 */
const LocaleLayout = async ({ children, params }: Props) => {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return (
    <html lang={locale} dir={dirOf(locale)} className={body.variable} suppressHydrationWarning>
      <body>
        <ThemeScript />
        <Messages ns={legalConfig(env) ? ["legal"] : []}>
          {/* First in the page, so keyboard and screen-reader users meet the choice first. */}
          {legalConfig(env) ? <CookieBanner /> : null}
          <MotionProvider>
            {/* usePathname is runtime data on catch-all routes: stream these two in. */}
            <Suspense fallback={null}>
              <RouteProgress />
            </Suspense>
            <WebVitalsReporter legal={legalConfig(env) !== null} />
            <ServiceWorkerRegister />
            <QueryProvider>
              <CommandActionsProvider>
                {children}
                <Suspense fallback={null}>
                  <LazyCommandPalette />
                </Suspense>
                <ShortcutSheet />
                <AnnouncerRegion />
                <Toaster />
              </CommandActionsProvider>
            </QueryProvider>
          </MotionProvider>
        </Messages>
      </body>
    </html>
  );
};

export default LocaleLayout;
