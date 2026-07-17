# ---- Base Stage ----
FROM node:lts-slim AS base
WORKDIR /app
# Toolchain for mediasoup
RUN apt-get update && apt-get install -y --no-install-recommends \
        python3 make g++ ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# ---- Dependencies Stage ----
FROM base AS dependencies
COPY server/package.json server/package-lock.json ./
RUN npm ci

# ---- Build Stage ----
FROM base AS build
COPY --from=dependencies /app/node_modules ./node_modules
COPY server/ ./
RUN npm run build

# ---- Production Stage ----
FROM base AS production
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json
RUN npm prune --omit=dev

# HTTP/Socket.IO port + mediasoup WebRTC media ports
EXPOSE 4000 40000-40100/udp 40000-40100/tcp

USER node
CMD ["npm", "run", "start"]