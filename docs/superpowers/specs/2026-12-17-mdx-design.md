# MDX: help pages with shipped components and build-time highlighting

David's next phase is MDX support, MDX components and code highlighting. He said yes to new dependencies. The content is help pages and docs kept in the repo, compiled at build time.

## Intent

An app built from the plugin can add a help page by dropping one `.mdx` file into the repo. The page renders with the app's own tokens and components, and its code blocks are highlighted. It works on all four variants, and the Workers ones pay nothing at runtime for it.

## Research

- **Plugins under Turbopack.** Turbopack is the default bundler in Next 16, and `@next/mdx` accepts remark and rehype plugins only as strings with JSON-serializable options. A function or theme object in the options fails the loader. Sources: [Next.js MDX guide](https://nextjs.org/docs/app/guides/mdx), [Nextra Turbopack notes](https://nextra.site/docs/guide/turbopack).
- **Shiki on Workers.** Shiki's default engine is Oniguruma WASM, and Workers cannot instantiate inline WASM. Its full bundle is about 1.2 MB gzip. Running Shiki as a rehype plugin at compile time avoids both problems: the output is static HTML with inline CSS variables. Sources: [regex engines](https://shiki.style/guide/regex-engines), [best performance](https://shiki.style/guide/best-performance).
- **Light and dark.** Shiki's dual themes with `defaultColor: false` emit `--shiki-light` and `--shiki-dark` variables on each token. A CSS rule picks one by theme, so there is no JS theme object.

## Goals

- **Dependencies, added to `references/dependencies.md`:**
  - `@next/mdx`
  - `@mdx-js/loader`
  - `@mdx-js/react`
  - `@types/mdx` (dev)
  - `@shikijs/rehype`
  - `shiki`
- **Config.**
  - `next.config.ts` wraps the config with `createMDX`, and `pageExtensions` gains `mdx`.
  - The rehype plugin is passed as `["@shikijs/rehype", { themes: { light, dark }, defaultColor: false, langs: [...] }]`.
  - The languages list is fixed and short: ts, tsx, js, json, bash, css, sql, diff, md.
- **Content.**
  - Pages are `src/content/help/<slug>.mdx`, and each exports `meta = { title, summary, order }`.
  - `src/content/help/index.ts` registers each page as `slug → () => import("./<slug>.mdx")`. It is a typed map, not a filesystem scan, so the bundler sees every import.
  - The template ships two pages: `getting-started` and `keyboard-shortcuts`. They are real copy about the template.
- **Routes.** Both routes sit inside `(dashboard)`, so they are signed in and inside the shell.
  - `/help` lists the pages in `order`, with title and summary.
  - `/help/[slug]` renders one page. Its `generateStaticParams` lists the registry, and an unknown slug gives `notFound()`.
  - Help joins the nav and the command palette.
- **`src/mdx-components.tsx`.** It maps tags to `src/components/mdx/`, which is built in-house with tokens only:
  - **Headings:** `h2` and `h3` get an id slugified from their text, and a visible `#` anchor link. `h1` comes from `meta.title`, so the MDX body starts at `h2`.
  - **`pre`:** a `CodeBlock`. It holds a copy button (a client island using `MorphIcon` copy-to-copied), and Shiki's spans stay intact. A language label sits on top if `data-language` is present. The block scrolls horizontally, is focusable and has a name, so keyboard users can scroll it.
  - **Inline `code`:** a token-styled chip.
  - **`a`:** internal links go through `next/link`. External links get `rel="noreferrer"` and a visible "opens in new tab" cue only when they open a new tab. By default they do not.
  - **`table`:** wrapped in a focusable, named scroll container.
  - **`img`:** goes through the existing `Img`.
  - **Components MDX can use by name:**
    - `Callout` (wraps `InlineNotice`, with tones info, warning, danger)
    - `Kbd`
    - `Steps` (an ordered list with "Step N of M" numbering)
- **Theme.** `theme.css` gains:
  - the `.shiki` light and dark variable switch, following the app's theme attribute;
  - a `forced-colors` fallback, where code turns into CanvasText on Canvas;
  - prose spacing on the help article container, using φ type-scale steps.
- **Rules.**
  - **`mdx-registry`:** every `.mdx` under `src/content/help/` is in the registry, and every registry entry has a file.
  - **`mdx-meta`:** every help `.mdx` exports `meta` and has no `# ` h1.
  - **`mdx-imports`:** `.mdx` files import only from `@/components/mdx`, so content cannot pull in app internals.
- **Benches.** `bench:a11y` and `bench:mobile` cover `/help` and `/help/getting-started`, which includes Shiki token contrast under axe in both themes.
- **Skill.** A new skill, `dashboard-mdx`, covers how to add a page, the components available, which languages are highlighted and how to add one, and why highlighting happens at build time. The usual docs come with it: README row, CHANGELOG, folder-map and the sibling lists.

## Non-goals

- Runtime MDX, MDX from the database or MDX written by users.
- Search across help.
- Versioned docs, i18n and a public docs site.
- Highlighting code outside MDX. Shiki stays at build time only. A runtime code viewer would be a separate decision.

## Anti-goals

- Any highlighter in the client or Worker bundle.
- Token colors that fail AA contrast in either theme.
- A code block or table that keyboard users cannot scroll.
- A help page that exists as a file but is unreachable, or the reverse.

## Approaches

- **A. `@next/mdx` with `@shikijs/rehype` at compile time (picked by David).** It needs the fewest dependencies and adds zero runtime cost on Workers. Typed `meta` stands in for a collections layer.
- B. content-collections or Velite. Typed frontmatter, at the cost of another build layer on four variants.
- C. Fumadocs or Nextra. A full docs UI that fights the tokens, shell and rules, and brings heavy dependencies.

## Constraints

- House rules apply:
  - Arrow functions, file headers and JSDoc.
  - Tests mirror `src/`, with no markup tests and no BS tests.
  - Template tests use `render`, `act` and `stubMedia`.
- Plugin options must stay JSON-serializable, because of Turbopack.
- The existing rules hold, including `motion` imports only in `shared/motion/` and focus outlines.
- Gates:
  - The four apps green.
  - pg build and d1 OpenNext build.
  - The a11y and mobile benches.
  - Plugin `bun run check`.

## Settled by Claude

- **Help pages are signed-in only, inside `(dashboard)`.** Cost if wrong: moving them to a public group and adding them to `PUBLIC_PATHS`.
- **Shiki themes are `github-light` and `github-dark`,** because both are close to AA. If axe flags a token, the fix is a CSS override per token class, not another theme. Cost if wrong: a later swap of theme names.
- **Heading ids are slugified in-house** instead of with `rehype-slug`, so there is one less dependency. Cost if wrong: an edge case in the slugs.
- **The registry is explicit rather than a glob,** because Turbopack needs static imports. The `mdx-registry` rule keeps it honest.
- **No `@tailwindcss/typography`.** Prose styles come from components and tokens.

## Left to the builder

- The exact prose spacing values, using tokens.
- The wording of the two shipped pages.
- The exact regex or AST shape of the three rules, in the style of the existing ones.

## Review (2026-12-17)

Built as planned, with these changes:
- **Heading ids come from `headingComponents()`, not a context provider.** Help pages are server components, which cannot read context. The help route passes fresh `h2` and `h3` components to the MDX body on each render.
- **Code blocks and tables scroll inside a focusable `<section>`,** the pattern ScrollPeek uses. Shiki's own `tabindex` on `pre` is dropped, so each block has a single tab stop.
- **Shiki options gained `addLanguageClass`, `defaultLanguage: "text"`, `fallbackLanguage: "text"` and `colorReplacements`.** All of them are JSON-safe.
  - The language label comes from the `language-<id>` class Shiki puts on `code`.
  - github-dark's comment gray (`#6a737d`, 3.05:1) becomes `#959da5` (5.3:1). The bench runs axe in light mode only, so dark contrast is checked against every token colour in the full theme.
- **Markdown images are not mapped,** because they carry no size and `next/image` needs one. Help pages ship without images.
- **MDX tables use the `ui/` table primitives,** because of the `raw-tables` rule.
- **`src/content/` and `src/mdx-components.tsx` joined the folder map.** `src/content/help/mdx.d.ts` types `.mdx` imports, because TypeScript 6 loads no `@types/*` packages by default.
- **The benches visit every help page** through `BENCH_EXTRA`. Heading `#` anchors got 44px touch targets after `bench:mobile` flagged them.

Fixed after review. Each fix has a test that failed first:
- **A plain fence is highlighted as text** (`defaultLanguage: "text"`). Before the fix it stayed unhighlighted and got the inline-code chip. Shown by a plain fence on getting-started, built before and after.
- **Slugs never collide.** "Setup", "Setup", "Setup 1" now give `setup`, `setup-1`, `setup-1-1`. The slug tests had never run, because the components project only picks up `.test.tsx`. The file is now `slug.test.tsx`.
- **App-path links keep their other attributes** (`...rest` reaches `next/link`).
- **Fence stripping in the rules** handles indented fences (inside `<Steps>`) and longer closing fences.
- **The nav parser reads a link that holds a whole template literal,** braces included. `/help/[slug]` now names `` `/help/${page.slug}` `` in full.
- **The skill states the one registry shape `mdx-registry` reads.** This is a doc change only.
- **`nav-list.test.tsx` clicks inside `act`.** Before this fix, the click outside `act` sometimes threw "window is not defined" after teardown. That race was already on main.

Ruling, not a fix:
- **The heading slugger advances once per heading render.** Server components render once per request, and StrictMode's double render applies only in the client. CodeBlock is the only client island, and headings are not inside it. Computing ids before render would need a local rehype plugin, which Turbopack can only take as a name. Cost if wrong: double-suffixed ids if a heading is ever moved into a client component.

No deferred minors.
