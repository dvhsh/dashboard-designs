---
name: dashboard-i18n
description: Use when adding or changing visible text in a dashboard-designs app, adding a language, formatting dates or numbers, linking or redirecting between pages, sending a translated email, or when i18n-jsx-text, i18n-keys, i18n-links or bench:pseudo fails. Every string lives in messages/<locale>/, English is served at today's URLs and other languages under a prefix, and the en-XA test language shows untranslated text in dev. Stage 3 alongside dashboard-design, dashboard-motion, dashboard-performance, dashboard-commands, dashboard-data-views, dashboard-feedback, dashboard-mobile, dashboard-charts, dashboard-streaming, dashboard-governance, dashboard-polish, dashboard-pages, dashboard-email, dashboard-auth-methods, dashboard-principles, dashboard-a11y and dashboard-mdx. Triggers on "i18n", "translate", "translation", "language", "locale", "next-intl", "messages", "pseudo-locale", "en-XA", "RTL", "date format", "number format".
---

# Dashboard i18n

Every word a person reads or hears comes from `messages/en/<namespace>.json` through next-intl. An app that only speaks English pays almost nothing for it: English pages stay at `/overview`, and the language menu stays hidden. Adding German is a folder and one env value.

## How it is wired

- `src/i18n/routing.ts` decides the locales. English is the default and is never prefixed (`localePrefix: "as-needed"`). Other locales live under `/<locale>/`. next-intl's `NEXT_LOCALE` cookie remembers the last one picked.
- Every page sits under `src/app/[locale]/`. `[locale]/layout.tsx` is the root layout: it sets `<html lang dir>`, and `request.ts` reads the locale from `next/root-params`, so pages still prerender under `cacheComponents`.
- `proxy.ts` runs next-intl's middleware first. In the data tier, the sign-in check runs on the path without its prefix, and a signed-out visitor is sent to sign-in in their own language.
- `src/i18n/english.ts` imports every English namespace statically. It is the type of every message key, and the fallback under every translation. The data tier adds its namespaces in `data-messages.ts`, and each target adds its own in `target-messages.ts`.

## Add a string

1. Put it in the namespace for its area: `messages/en/records.json`, under a key that says what it is (`reset.title`), not what it reads.
2. Read it with `useTranslations("records")` in a component, or `await getTranslations("records")` in an async server component. In a page's metadata, use `export const generateMetadata = titled("records.title");`.
3. A client component reads only the namespaces it is sent. The layout sends the shell's (`common`, `nav`, `shell`, `feedback`, `charts`, `help`, `errors`). A page that needs more wraps its tree in `<Messages ns={["records"]}>` from `@/i18n/provider`.
4. A sentence with a link in it is one message with a tag, so translators can move the link: `"haveAccount": "Have an account? <link>Sign in</link>"` and `t.rich("haveAccount", { link: (c) => <Link href="/sign-in">{c}</Link> })`.
5. Plurals and choices use ICU: `"{count, plural, one {# result} other {# results}}"`.

Registries hold full keys, not text. `NAV` labels, shortcuts, setup steps and palette group titles are `MessageKey`s (`"nav.records"`), and the component translates them with `useTranslations()`.

## Text from the server

Library code stays free of React and locale. What it says travels as a message key:

- `new AppError("CONFLICT", "account.errors.emailTaken")`. With no message, the key is `errors.<CODE>`. API clients read `code`. `message` carries the key.
- A key that needs values carries them like a query. Build it with `keyWith("account.errors.passwordShort", { min: PASSWORD_MIN })` (`src/i18n/key-with.ts`), which escapes the values.
- Whatever shows it translates it: `useText()` in a component, or `await getText()` on the server. A string that is not a key, such as better-auth's own text, shows as it came. `FormError`, `Field`, `useRunAction` and the toasts already do this.

## Dates, numbers and charts

Use `useFormatter()` or `await getFormatter()`, never `toLocaleString` or `new Intl.*` with a fixed locale. Chart helpers take the locale: `formatValue(v, "number", locale)`, `formatX(x, "day", locale)`. `summarize(spec, t, locale)` takes a translator for `charts.summary`.

## Links and redirects

Import `Link`, `redirect`, `useRouter`, `usePathname` and `getPathname` from `@/i18n/navigation`, and write hrefs without the locale. The page's locale is added for you. Server code redirects with `await localeRedirect("/sign-in")`. Code outside React that builds a URL uses `localePath(locale, "/invite?token=…")`. `AppPath` types a locale-free path against the app's real pages.

## Email

A mail builder takes `MailLang` as its last argument. Get it with `await mailLang(await currentLocale())`, which gives the language of the person making the request. An invite goes out in the inviter's language. The email's links open in that language, and `<html lang>` says which one it is. Components that receive the translator as a prop name their namespace in their header (`i18n-namespace: email`), so `i18n-keys` can find the keys.

## Add a language

1. Copy any namespace you translate to `messages/de/<namespace>.json`. A missing file or key shows English. It never shows a raw key.
2. Set `I18N_LOCALES=de` (a comma list, English is always served). If the language is not in `LOCALE_NAMES` in `routing.ts`, add its name in its own language.
3. The language menu appears in the sidebar and the drawer, and the palette gains "Switch language to Deutsch".
4. `<html dir>` comes from `dirOf(locale)`, which knows Arabic, Persian, Hebrew and Urdu. No right-to-left layout is checked yet. Test a right-to-left language before shipping it.

## en-XA, the test language

Outside production every page is also served at `/en-XA/…`. Every message there is accented, about a third longer, and in brackets: `[Ŕéçóŕđš~~~]`.

- Plain English on an en-XA page is text that skipped the message files.
- Clipped or overflowing text is a layout that will break in a longer language.

`bun run bench:pseudo` visits every bench route in en-XA after it loads, and fails on plain words outside brackets. `bun run bench:a11y --locale en-XA` runs the accessibility checks (reflow, target size, text spacing) on the longer text. The bench build serves en-XA because `bench/lib/app.ts` sets `I18N_PSEUDO=bench`. Never set that in a real deployment: it serves en-XA in production. Only the exact value `bench` counts.

Data is not interface text. Record cells, activity items, chart ticks and chart tables carry `translate="no"`, which the bench skips, and so do browser translators. Mark any region that shows data the same way.

## What stays English

- Help pages (`src/content/help/*.mdx`). Their chrome is translated, and the article carries `lang="en"`.
- `global-error.tsx` and `global-not-found.tsx`, because no locale exists above them.
- Dev-only files marked `i18n-ignore-file: <reason>` in their header: the motion gallery and the email previews.
- The placeholder home page until the design stage replaces it, which is marked `i18n-ignore`.

## Rules

| Rule | Fails on | Fix |
|---|---|---|
| `i18n-jsx-text` | Words in JSX text, or in `aria-label`, `title`, `alt`, `placeholder`, `label` or `heading` set to a string | Move it to messages. For a deliberate literal (a brand name), put `i18n-ignore` on the line or the line above. |
| `i18n-keys` | A translation key English lacks; different ICU arguments, tags or select cases than English; an English message that does not parse; an English key no code uses | Fix the translation, or delete the unused key. |
| `i18n-links` | `next/link`, or `redirect`, `permanentRedirect`, `useRouter` or `usePathname` from `next/navigation`, outside `src/i18n/` | Import from `@/i18n/navigation`. |

`i18n-keys` counts a key as used when its full key appears in a string, when its path appears in a file that opens its namespace (`useTranslations("records")`, `getTranslations({ namespace })` or an `i18n-namespace:` header), or when a template literal starts with it (`` `kinds.${kind}` ``).
