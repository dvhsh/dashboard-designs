# Tier 4 Security, Deploy, PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Security headers, cookie-only proxy, Docker deploy, PWA and threat model in the templates.

**Architecture:** Pure builders (headers, public paths, SW script, manifest) live in `src/constants` and `src/lib` with unit tests; thin Next files (`next.config.ts`, `proxy.ts`, `manifest.ts`, `sw.js/route.ts`) call them.

**Tech Stack:** Next.js 16, better-auth, Vitest, Docker.

**Spec:** `docs/superpowers/specs/2026-12-17-security-deploy-design.md`

## Global Constraints

- Arrow functions only. House header and JSDoc on every file. Tests in `tests/`. No new deps.

## Review Focus

- `/sign-in?next=//evil.com`: the proxy builds `next` from the request path only.
- A request with an API key and no cookie to `/api/metrics`: proxy lets it through.
- `/sw.js` and `/manifest.webmanifest` signed out: served, not redirected.
- SW: a POST, a cross-origin GET or an `/api/` GET is never cached.
- Proxy redirect carries the security headers.

---

### Task 1: Security headers and next.config
Create `templates/stack/src/constants/security-headers.ts`, `templates/stack/next.config.ts`; test `tests/constants/security-headers.test.ts`. Skill step 5 removes the scaffold's `next.config.ts` before rendering.
- [ ] Tests: prod CSP has `frame-ancestors 'none'`, `object-src 'none'`, no `unsafe-eval`; dev has `unsafe-eval`; `securityHeaders` lists HSTS, nosniff, COOP. Fail, implement, pass, commit `feat(security): headers and next config`.

### Task 2: Proxy
Create `templates/data/common/src/lib/auth/public-paths.ts` (`PUBLIC_PATHS`, `isPublicPath`), `templates/data/common/src/proxy.ts` (`proxy`, `config`); tests mirror.
- [ ] Tests: `/sign-in`, `/sw.js`, `/api/x` public; `/sign-inx` not; proxy with no cookie on `/reports?a=1` redirects to `/sign-in?next=%2Freports%3Fa%3D1` with CSP header; with cookie passes. Commit `feat(security): cookie-only proxy`.

### Task 3: PWA
Create `templates/stack/src/constants/pwa.ts`, `src/lib/pwa/service-worker.ts` (`offlineHtml`, `serviceWorkerScript`), `src/app/manifest.ts`, `src/app/sw.js/route.ts`, `src/app/icon.svg`, `src/components/shared/service-worker-register.tsx`; tests for service-worker. Skill mounts the register in layout.
- [ ] Tests: script contains version, skips non-GET and cross-origin, caches only `/_next/static/`; offline HTML escapes the name. Commit `feat(pwa): manifest, service worker, offline page`.

### Task 4: Deploy and threat model
Create `templates/stack/Dockerfile`, `templates/stack/.dockerignore`, `templates/data/{mongo,postgres}/compose.yaml`, `templates/governance/THREAT-MODEL.md`. Docs: SKILL.md, CHANGELOG, governance skill lists the threat model.
- [ ] Gate: sync both scratch apps, lint, typecheck, test with coverage, build; plugin `bun run check`. Commit `feat(deploy): dockerfile, compose and threat model`.
