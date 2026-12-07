##### BUILDER STAGE #####
FROM node:22-alpine AS builder

# Runtime dependencies are prebuilt for Alpine (sharp/rollup musl binaries),
# so no compiler toolchain is needed during install.
ENV NODE_ENV=production

WORKDIR /app

# Install dependencies first (layer cache).
# --ignore-scripts skips native rebuilds (better-sqlite3 is only a dev dependency).
COPY backend/package*.json ./
RUN npm ci --legacy-peer-deps --ignore-scripts --no-audit --no-fund

# Copy backend source
COPY backend/ .

# Build Strapi (compiles TS → dist/, builds admin panel)
RUN npm run build

##### PRODUCTION STAGE #####
FROM node:22-alpine AS production

RUN apk add --no-cache curl

ENV NODE_ENV=production
ENV NODE_OPTIONS="--dns-result-order=ipv4first"
ENV PORT=1337
ENV HOST=0.0.0.0

WORKDIR /app

# Copy compiled app and runtime dependencies
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/favicon.png ./favicon.png

RUN mkdir -p /app/public/uploads

EXPOSE 1337

CMD ["npm", "run", "start"]
