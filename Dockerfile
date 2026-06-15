# ============================================================
# Aura - Multi-stage Docker Build
# Single image: Express serves API + Admin SPA + Client SPA
# ============================================================

# Stage 1: Install dependencies (pnpm workspace)
FROM node:22-alpine AS deps
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.14.0 --activate

COPY pnpm-lock.yaml package.json pnpm-workspace.yaml ./
COPY packages/server/package.json packages/server/
COPY packages/admin/package.json packages/admin/
COPY packages/client/package.json packages/client/
RUN pnpm install --frozen-lockfile --config.confirmModulesPureness=false

# Stage 2: Build all packages
FROM node:22-alpine AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.14.0 --activate

# Copy node_modules from deps
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/server/node_modules ./packages/server/node_modules
COPY --from=deps /app/packages/admin/node_modules ./packages/admin/node_modules
COPY --from=deps /app/packages/client/node_modules ./packages/client/node_modules

# Copy source code
COPY . .

# Build Client (C端)
RUN pnpm build:client

# Build Admin (管理后台, base: /admin/)
RUN pnpm build:admin

# Generate Prisma Client
RUN cd packages/server && npx prisma generate

# Build Server (API)
RUN pnpm build:server

# Stage 3: Production dependencies (flat npm for clean node_modules)
FROM node:22-alpine AS prod-deps
WORKDIR /app
COPY packages/server/package.json ./
RUN npm install --omit=dev --ignore-scripts

# Copy prisma schema and generate client in this clean context
COPY packages/server/prisma ./prisma
RUN npx prisma generate --schema=./prisma/schema.prisma

# Stage 4: Production image
FROM node:22-alpine AS production
WORKDIR /app

# Copy flat production node_modules (with prisma client generated inside)
COPY --from=prod-deps /app/node_modules ./node_modules

# Copy built server
COPY --from=builder /app/packages/server/dist ./dist
COPY --from=builder /app/packages/server/package.json ./
COPY --from=builder /app/packages/server/prisma ./prisma

# Install prisma CLI for migrate deploy
RUN npm install -g prisma@6

# Frontend static files
COPY --from=builder /app/packages/admin/dist ./public/admin
COPY --from=builder /app/packages/client/dist ./public/client

# Create data and uploads directories
RUN mkdir -p /app/data /app/uploads

# Non-root user for security
RUN addgroup -g 1001 -S aura && \
    adduser -S aura -u 1001 && \
    chown -R aura:aura /app
USER aura

EXPOSE 3080
ENV NODE_ENV=production

# Run migrations then start server
CMD ["sh", "-c", "prisma migrate deploy --schema=./prisma/schema.prisma && node dist/app.js"]
