FROM node:22-alpine AS base
WORKDIR /app
RUN corepack enable

# ── Dependencies ──────────────────────────────────────────────────────────────
FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# ── Build ─────────────────────────────────────────────────────────────────────
FROM deps AS build
COPY . ./
ARG VITE_GOOGLE_ENABLED=true
ENV VITE_GOOGLE_ENABLED=$VITE_GOOGLE_ENABLED
RUN pnpm build

# ── Runner ────────────────────────────────────────────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3100

COPY --from=deps  /app/node_modules ./node_modules
COPY --from=build /app/dist         ./dist
COPY --from=build /app/scripts      ./scripts
COPY --from=build /app/package.json ./package.json

EXPOSE 3100

CMD ["node", "scripts/start.mjs"]
