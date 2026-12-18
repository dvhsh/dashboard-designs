# Approved dependencies

Avoid new dependencies. Build in-house unless that is unreasonable. Anything not in this table needs David's OK before it is added, and the architecture test `dependencies` fails on a package missing from it. Versions are never pinned here: install latest.

| Package                     | Kind    | Reason                                     |
| --------------------------- | ------- | ------------------------------------------ |
| `next`                      | runtime | Framework                                  |
| `react`                     | runtime | Framework                                  |
| `react-dom`                 | runtime | Framework                                  |
| `zod`                       | runtime | Env, input and command schemas             |
| `better-auth`               | runtime | Auth standard                              |
| `@better-auth/api-key` | runtime | Service keys with permissions (split from better-auth in 1.7). Other first-party `@better-auth/*` plugins and adapters are pre-approved |
| `@better-auth/passkey` | runtime | Passkeys (WebAuthn), used when `SIGN_IN.passkey` is on. Brings `@simplewebauthn/server` and `@simplewebauthn/browser` |
| `uqr` | runtime | Draws the TOTP setup QR code as SVG, used when `SIGN_IN.totp` is on. No dependencies |
| `mongodb`                   | runtime | DB driver when the project uses MongoDB    |
| `pg`                        | runtime | DB driver when the project uses Postgres   |
| `@types/pg` | dev | Types for `pg` |
| `redis`                     | runtime | Cache store (Coolify target)               |
| `pino`                      | runtime | Structured logs (Coolify target)           |
| `pino-pretty` | dev | Readable logs in development (Coolify target) |
| `@opennextjs/cloudflare` | runtime | Next.js on Cloudflare Workers (Cloudflare target) |
| `wrangler` | dev | Cloudflare CLI: dev server, types, D1 migrations, deploy (Cloudflare target) |
| `cmdk`                      | runtime | Command palette                            |
| `@modelcontextprotocol/sdk` | runtime | The dashboard's MCP server                 |
| `radix-ui`                  | runtime | Pulled in by shadcn primitives             |
| `sonner`                    | runtime | Toasts                                     |
| `motion`                    | runtime | Animation, imported as `motion/react`      |
| `@next/mdx` | runtime | Compiles help pages (`src/content/help/*.mdx`) at build time |
| `@mdx-js/loader` | runtime | The MDX loader `@next/mdx` runs |
| `@mdx-js/react` | runtime | `useMDXComponents` maps MDX tags to `src/components/mdx/` |
| `@shikijs/rehype` | runtime | Highlights MDX code blocks while they compile; never imported from `src/` |
| `shiki` | runtime | The highlighter `@shikijs/rehype` runs at build time; no highlighter ships to the browser or Worker |
| `@types/mdx` | dev | Types for `.mdx` imports |
| `next-intl` | runtime | Locale routing, the locale cookie, and message formatting on the server and in client components (`dashboard-i18n`) |
| `react-aria-components` | runtime | Combobox, multi-select, date and range pickers, file drop zone: keyboard, focus and screen-reader handling (`dashboard-inputs`); imported only in `src/components/ui/` |
| `@internationalized/date` | runtime | Plain `CalendarDate` values for the pickers and `src/lib/dates/` (comes with `react-aria-components`) |
| `@tanstack/react-query` | runtime | Client cache: cached data first, cancellation, optimistic updates |
| `@tanstack/react-virtual` | runtime | Virtualized long lists |
| `cmdk` | runtime | Command palette: combobox semantics, filtering, keyboard navigation (brings `@radix-ui/react-dialog`) |
| `typescript`                | dev     | Types                                      |
| `tailwindcss`               | dev     | Styles                                     |
| `@tailwindcss/turbopack` | dev | Tailwind v4 Turbopack loader (create-next-app default) |
| `@tailwindcss/postcss` | dev | Tailwind v4 PostCSS plugin, when not on Turbopack |
| `@types/node`               | dev     | Types                                      |
| `@types/react`              | dev     | Types                                      |
| `@types/react-dom`          | dev     | Types                                      |
| `@biomejs/biome`            | dev     | Lint and format                            |
| `vitest`                    | dev     | Tests                                      |
| `jsdom`                     | dev     | DOM for component tests                    |
| `@testing-library/react`    | dev     | Component tests                            |
| `mongodb-memory-server`     | dev     | In-memory MongoDB for tests                |
| `@electric-sql/pglite`      | dev     | In-memory Postgres for tests               |
| `@google/design.md`         | dev     | Lints DESIGN.md                            |
| `web-vitals` | runtime | Field Core Web Vitals from real users |
| `@vitest/coverage-v8` | dev | Coverage floor (90% on lib and utils) |
| `playwright` | dev | Bench: phone layout, LCP, TTFB and click timing |
| `axe-core` | dev | Bench: accessibility scan (WCAG A and AA) |
| `bippy` | dev | Bench: re-render counts |
| `recharts` | runtime | Charts (dashboard-charts), loaded lazily behind next/dynamic |
| `resend` | runtime | Email provider SDK (dashboard-email); imported only by `src/lib/mail/resend.ts` |
| `@react-email/components` | runtime | Email templates and `render` (dashboard-email), server only |
