# Folder map

Every dashboard uses `src/`. These are the only entries allowed directly in `src/`:

| Entry                | Holds                                                                                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/`               | Routes, layouts, route handlers, `manifest.ts`, `globals.css`. No business logic.                                                                                    |
| `components/`        | React components. `ui/` holds shadcn primitives only. `shared/` holds building blocks used by two or more features. Everything else lives in one folder per feature. |
| `lib/`               | Server and shared logic: data access, auth, cache, commands, observability. One folder per concern once it has more than one file.                                   |
| `constants/`         | Plain values: permission maps, cache profiles, shortcuts, route lists. No functions with side effects.                                                               |
| `utils/`             | Small pure helpers with no app knowledge (formatting, parsing).                                                                                                      |
| `hooks/`             | React hooks shared across features. Optional.                                                                                                                        |
| `types/`             | Shared TypeScript types. Optional.                                                                                                                                   |
| `instrumentation.ts` | Next.js instrumentation hook.                                                                                                                                        |
| `proxy.ts`           | Next.js proxy (formerly middleware).                                                                                                                                 |

## Tests

Tests live in top-level `tests/`, mirroring `src/`. `src/lib/env.ts` is tested by `tests/lib/env.test.ts`. No `*.test.*` or `*.spec.*` file anywhere under `src/`.

- `tests/_helpers/`: setup and shared test utilities.
- `tests/architecture/`: rules as tests (this folder map, headers, dependencies).

## Import direction

`app` may import anything. `components` may import `lib`, `constants`, `utils`, `hooks`, `types`. `lib` never imports from `app` or `components`. `utils` and `constants` import nothing from the app.

## Route props

Declare layout and page props locally (`Readonly<{ children: React.ReactNode }>`, a local `PageProps` interface). Next's generated global `LayoutProps` and `PageProps` do not resolve under TypeScript 7.
