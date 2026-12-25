FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS tools
RUN npm install --global --no-audit --no-fund pnpm@11.25.0
COPY package.json pnpm-lock.yaml ./

FROM tools AS production-dependencies
RUN --mount=type=cache,id=tgh-pnpm,target=/pnpm/store \
    pnpm install --prod --frozen-lockfile --store-dir=/pnpm/store

FROM tools AS build
RUN --mount=type=cache,id=tgh-pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir=/pnpm/store
COPY tsconfig.json next.config.ts redirects.json ./
COPY src ./src
COPY scripts ./scripts
COPY content ./content
COPY public ./public
ARG SITE_ENV=staging
RUN --network=none --mount=type=tmpfs,target=/app/.next/cache \
    case "$SITE_ENV" in staging|production) ;; *) exit 2 ;; esac && \
    pnpm build && printf '%s' "$SITE_ENV" > .next/site-environment

FROM base AS runtime
ENV NODE_ENV=production LISTEN_HOST=0.0.0.0 PORT=3000 SITE_ENV=staging
COPY --from=production-dependencies /app/node_modules ./node_modules
# Assemble one allowlisted payload without granting the web user permission
# to modify content, server scripts or static assets. ISR needs writable caches.
# Next keeps refreshed pages in route-cache. If it cannot, a page falls back to its
# build copy, which has no prices or reviews from the CRM.
RUN --network=none --mount=type=bind,from=build,source=/app,target=/bundle \
    cd /bundle && cp -R --parents .next .enhance public content package.json next.config.ts redirects.json \
        scripts/container.ts scripts/start.ts scripts/lead-worker.ts scripts/performance/document.ts \
        src/server/leads src/lib/attribution.ts src/lib/lead-contact.ts /app && \
    cd /app && chmod -R a+rX .next .enhance public content package.json next.config.ts redirects.json scripts src && \
    mkdir -p .next/cache .next/server/route-cache && \
    chown -R node:node .next/cache .next/server/app .next/server/route-cache && \
    node --input-type=module -e 'await import("./scripts/lead-worker.ts")'
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=8s --start-period=20s --retries=3 \
    CMD ["node", "scripts/container.ts", "health"]
CMD ["node", "scripts/container.ts", "web"]
