# Approved dependencies

Avoid new dependencies. Build in-house unless that is unreasonable. Anything not in this table needs David's OK before it is added, and the architecture test `dependencies` fails on a package missing from it. Versions are never pinned here: install latest.

| Package                     | Kind    | Reason                                     |
| --------------------------- | ------- | ------------------------------------------ |
| `next`                      | runtime | Framework                                  |
| `react`                     | runtime | Framework                                  |
| `react-dom`                 | runtime | Framework                                  |
| `zod`                       | runtime | Env, input and command schemas             |
| `better-auth`               | runtime | Auth standard                              |
| `mongodb`                   | runtime | DB driver when the project uses MongoDB    |
| `drizzle-orm`               | runtime | Query layer when the project uses Postgres |
| `pg`                        | runtime | DB driver when the project uses Postgres   |
| `redis`                     | runtime | Cache store                                |
| `pino`                      | runtime | Structured logs                            |
| `cmdk`                      | runtime | Command palette                            |
| `@modelcontextprotocol/sdk` | runtime | The dashboard's MCP server                 |
| `radix-ui`                  | runtime | Pulled in by shadcn primitives             |
| `sonner`                    | runtime | Toasts                                     |
| `motion`                    | runtime | Animation, imported as `motion/react`      |
| `typescript`                | dev     | Types                                      |
| `tailwindcss`               | dev     | Styles                                     |
| `@tailwindcss/postcss`      | dev     | Tailwind v4 PostCSS plugin                 |
| `@types/node`               | dev     | Types                                      |
| `@types/react`              | dev     | Types                                      |
| `@types/react-dom`          | dev     | Types                                      |
| `@biomejs/biome`            | dev     | Lint and format                            |
| `vitest`                    | dev     | Tests                                      |
| `jsdom`                     | dev     | DOM for component tests                    |
| `@testing-library/react`    | dev     | Component tests                            |
| `@vitejs/plugin-react`      | dev     | JSX in Vitest                              |
| `vite-tsconfig-paths`       | dev     | `@/` alias in Vitest                       |
| `mongodb-memory-server`     | dev     | In-memory MongoDB for tests                |
| `@electric-sql/pglite`      | dev     | In-memory Postgres for tests               |
| `@google/design.md`         | dev     | Lints DESIGN.md                            |
