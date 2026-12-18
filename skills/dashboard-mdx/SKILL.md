---
name: dashboard-mdx
description: Use when adding or editing help pages or in-app docs in a dashboard-designs app - MDX files in src/content/help/, the /help routes, callouts, steps, keyboard keys, code blocks with copy, tables - or when choosing or adding a highlighted language, or when mdx-registry, mdx-meta or mdx-imports fails. Stage 3 alongside dashboard-design, dashboard-motion, dashboard-performance, dashboard-commands, dashboard-data-views, dashboard-feedback, dashboard-mobile, dashboard-charts, dashboard-streaming, dashboard-governance, dashboard-polish, dashboard-pages, dashboard-email, dashboard-auth-methods, dashboard-principles, dashboard-a11y and dashboard-i18n. Triggers on "mdx", "help page", "docs page", "documentation", "code highlighting", "syntax highlighting", "shiki", "code block", "callout", "markdown content".
---

# Dashboard MDX

Help pages are MDX files kept in the repo and compiled at build time by `@next/mdx`. Code in them is highlighted by Shiki during that compile, so the page arrives as plain HTML. No highlighter ships to the browser or the Worker.

## Add a page

1. Write `src/content/help/<slug>.mdx`. Start it with its meta, then the body from `##` down:

   ```mdx
   export const meta = { title: "Billing", summary: "How invoices work.", order: 3 };

   Invoices go out on the first of the month.

   ## Change the card
   ```

2. Add one line to `HELP_PAGES` in `src/content/help/index.ts`, in exactly this shape: `"billing": () => import("./billing.mdx"),`. The key is the file name. `mdx-registry` reads that shape only, so an `async` loader or a variable reads as an unregistered page.

`/help` lists pages by `order`, then title. `/help/<slug>` renders one page with `meta.title` as its h1, and any other slug is a 404. Every page is prerendered, and the a11y and mobile benches visit all of them.

## What a page can use

| In MDX | Renders as |
|---|---|
| `##`, `###` | A heading with an id from its text (unique on the page) and a `#` link to it |
| A fenced code block | `CodeBlock`: Shiki colours, a language label, a copy button, keyboard scrolling |
| `` `code` `` | An inline code chip |
| `[text](/path)` | `next/link` for app paths; plain links for `#` and `mailto:`; `rel="noreferrer"` for other sites, in the same tab |
| A table | The `ui/` table primitives inside a keyboard-scrollable region |
| `<Callout tone="warning" title="…">` | `InlineNotice` (info, warning, danger) |
| `<Kbd>⌘</Kbd>` | One key |
| `<Steps>` | An ordered list, each child labelled "Step N of M" |

These names need no import. A page imports nothing except from `@/components/mdx/`, and help pages have no images yet: markdown images carry no size, and `next/image` needs one.

## Highlighting

Shiki runs as a rehype plugin in `next.config.ts`. Turbopack takes plugins only as a name with JSON options, so the config holds no functions or theme objects.

- **Themes:** `github-light` and `github-dark` with `defaultColor: false`. Each token carries `--shiki-light` and `--shiki-dark`, and `theme.css` picks one the same way `dark:` does. Under forced colors, code becomes the system's text on canvas.
- **Contrast:** github-dark's comment gray is 3.05:1, so `colorReplacements` swaps it for `#959da5` (5.3:1). A new theme needs the same check: every token colour must be 4.5:1 on that theme's background.
- **Languages:** ts, tsx, js, json, bash, css, sql, diff and md. To add one, append its Shiki id to `langs`. A fence with no language, or one not in `langs`, renders as plain text in the theme colours with no label.

## Rules

| Rule | Fails |
|---|---|
| `mdx-registry` | a page missing from `HELP_PAGES`, an entry with no file, or a key that is not its file name |
| `mdx-meta` | a page without `export const meta`, or a `#` heading outside a code fence |
| `mdx-imports` | a page importing anything outside `@/components/mdx/`, or any `src/` file importing `shiki` or `@shikijs/*` |

## Not here

MDX from the database or from users would need a runtime compiler, and Workers cannot `eval`. Keep that content as plain text or Markdown rendered without components. Help search, versioned docs and a public docs site are out of scope.
