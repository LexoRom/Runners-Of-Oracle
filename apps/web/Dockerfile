# Contexte de build : racine du monorepo (lockfile unique).
#   docker build -f apps/web/Dockerfile .
FROM node:22-alpine AS builder
WORKDIR /app
ENV HUSKY=0

# Manifestes de tous les workspaces : `npm ci` exige le lockfile racine complet.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY services/runner/package.json services/runner/package.json

RUN npm ci

COPY apps/web ./apps/web
RUN npm run build -w @codequest/web

FROM nginx:1.27-alpine AS runner
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
