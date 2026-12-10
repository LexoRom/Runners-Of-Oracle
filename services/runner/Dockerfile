# Contexte de build : racine du monorepo (lockfile unique).
#   docker build -f services/runner/Dockerfile .
FROM node:22-alpine AS builder
WORKDIR /app
ENV HUSKY=0

# Manifestes de tous les workspaces : `npm ci` exige le lockfile racine complet.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY services/runner/package.json services/runner/package.json

RUN npm ci

COPY services/runner/tsconfig.json services/runner/
COPY services/runner/src services/runner/src
RUN npm run build -w @codequest/runner

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup -g 1001 -S nodejs && adduser -S runner -u 1001
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/services/runner/dist ./dist
COPY --from=builder /app/services/runner/package.json ./package.json

USER runner
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:4000/health || exit 1

CMD ["node", "dist/index.js"]
