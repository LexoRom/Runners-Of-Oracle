# Contexte de build : racine du monorepo (lockfile unique).
#   docker build -f apps/api/Dockerfile .
# ── Étape 1 : dépendances + build ────────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app
ENV HUSKY=0

# Manifestes de tous les workspaces : `npm ci` exige le lockfile racine complet.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY services/runner/package.json services/runner/package.json

RUN npm ci

COPY apps/api/tsconfig*.json apps/api/
COPY apps/api/src apps/api/src
COPY apps/api/prisma apps/api/prisma

RUN npx prisma generate --schema apps/api/prisma/schema.prisma
RUN npm run build -w @codequest/api

# ── Étape 2 : image d'exécution (légère, non-root) ──────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup -g 1001 -S nodejs && adduser -S nestjs -u 1001

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/apps/api/prisma ./prisma
COPY --from=builder /app/apps/api/package.json ./package.json

USER nestjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/v1/health || exit 1

CMD ["node", "dist/main.js"]
