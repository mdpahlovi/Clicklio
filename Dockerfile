# ===== Build =====
FROM node:lts-slim AS build

WORKDIR /app
ENV NPM_CONFIG_UPDATE_NOTIFIER=false

# Install dependencies
COPY server/package.json server/package-lock.json ./
RUN npm ci

COPY server/ ./
RUN npm run build

# ===== Production =====
FROM node:lts-slim AS production

WORKDIR /app
ENV NODE_ENV=production NPM_CONFIG_UPDATE_NOTIFIER=false

# Install production dependencies only
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json

# HTTP/Socket.IO port
EXPOSE 4000

CMD ["node", "dist/main"]
