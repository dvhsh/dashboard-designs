# @file Dockerfile
# @author {{owner}} (@{{github}})
# @created {{created}}
# @description Bun installs, Node builds the standalone bundle; Node runs it as a non-root user. Coolify builds this file.

# Node runs next build, as it does in local checks; Bun only installs.
FROM node:24-alpine AS build
COPY --from=oven/bun:1-alpine /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
# public/ is optional in the app; the runtime stage copies it either way.
RUN mkdir -p public
# Coolify passes the commit as a build arg; next.config stamps the service worker with it.
ARG SOURCE_COMMIT=""
ENV SOURCE_COMMIT=$SOURCE_COMMIT
# Build-time env: metadataBase, the served locales and the captcha site key are baked in.
# Coolify passes them as build args (compose.yaml lists them). Never pass secrets here.
ARG APP_URL=""
ARG I18N_LOCALES=""
ARG CAPTCHA_SITE_KEY=""
ENV APP_URL=$APP_URL I18N_LOCALES=$I18N_LOCALES CAPTCHA_SITE_KEY=$CAPTCHA_SITE_KEY
ENV NEXT_TELEMETRY_DISABLED=1
# Real env arrives at run time; the build only needs the schema to pass.
RUN SKIP_ENV_VALIDATION=true bun run build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
# Liveness only: /api/health makes no upstream calls, so a slow database never restarts the app.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
