FROM node:20-alpine AS builder

RUN apk add --no-cache openssl

WORKDIR /app

# Copy root package files
COPY package.json ./
COPY tsconfig.base.json ./

# Copy shared packages
COPY packages/shared-types/package.json packages/shared-types/
COPY packages/shared-types/tsconfig.json packages/shared-types/
COPY packages/shared-types/src packages/shared-types/src

COPY packages/shared-events/package.json packages/shared-events/
COPY packages/shared-events/tsconfig.json packages/shared-events/
COPY packages/shared-events/src packages/shared-events/src

# Copy service
COPY apps/order-service/package.json apps/order-service/
COPY apps/order-service/tsconfig.json apps/order-service/
COPY apps/order-service/src apps/order-service/src

# Copy Prisma schema
COPY prisma ./prisma

# Install deps
RUN npm install --workspace=packages/shared-types --workspace=packages/shared-events --workspace=apps/order-service

# Generate Prisma client
RUN npx prisma generate --schema=prisma/schema.prisma

# Build shared packages first, then service
RUN npm run build --workspace=packages/shared-types
RUN npm run build --workspace=packages/shared-events
RUN npm run build --workspace=apps/order-service

FROM node:20-alpine

RUN apk add --no-cache openssl

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared-types/dist ./packages/shared-types/dist
COPY --from=builder /app/packages/shared-types/package.json ./packages/shared-types/
COPY --from=builder /app/packages/shared-events/dist ./packages/shared-events/dist
COPY --from=builder /app/packages/shared-events/package.json ./packages/shared-events/
COPY --from=builder /app/apps/order-service/dist ./apps/order-service/dist
COPY --from=builder /app/apps/order-service/package.json ./apps/order-service/
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./

# Copy entrypoint script
COPY apps/order-service/entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh

EXPOSE 3001

CMD ["./entrypoint.sh"]
