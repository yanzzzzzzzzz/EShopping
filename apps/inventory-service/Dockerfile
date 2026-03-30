FROM node:20-alpine AS builder

RUN apk add --no-cache openssl

WORKDIR /app

# Copy root package files
COPY package.json ./
COPY tsconfig.base.json ./

# Copy prisma schema
COPY prisma ./prisma

# Copy shared packages
COPY packages/shared-types/package.json packages/shared-types/
COPY packages/shared-types/tsconfig.json packages/shared-types/
COPY packages/shared-types/src packages/shared-types/src

COPY packages/shared-events/package.json packages/shared-events/
COPY packages/shared-events/tsconfig.json packages/shared-events/
COPY packages/shared-events/src packages/shared-events/src

# Copy service
COPY apps/inventory-service/package.json apps/inventory-service/
COPY apps/inventory-service/tsconfig.json apps/inventory-service/
COPY apps/inventory-service/src apps/inventory-service/src

# Install deps
RUN npm install --workspace=packages/shared-types --workspace=packages/shared-events --workspace=apps/inventory-service

# Generate Prisma client
RUN npx prisma generate --schema=prisma/schema.prisma

# Build shared packages first, then service
RUN npm run build --workspace=packages/shared-types
RUN npm run build --workspace=packages/shared-events
RUN npm run build --workspace=apps/inventory-service

FROM node:20-alpine

RUN apk add --no-cache openssl

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-types/dist ./packages/shared-types/dist
COPY --from=builder /app/packages/shared-types/package.json ./packages/shared-types/
COPY --from=builder /app/packages/shared-events/dist ./packages/shared-events/dist
COPY --from=builder /app/packages/shared-events/package.json ./packages/shared-events/
COPY --from=builder /app/apps/inventory-service/dist ./apps/inventory-service/dist
COPY --from=builder /app/apps/inventory-service/package.json ./apps/inventory-service/
COPY --from=builder /app/package.json ./

EXPOSE 3004

CMD ["node", "apps/inventory-service/dist/index.js"]
