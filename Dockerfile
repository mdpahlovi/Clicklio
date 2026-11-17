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

# Install production dependencies
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

# Drizzle Kit CLI is needed at runtime for `npm run db:migrate`.
RUN npm install --no-save "drizzle-kit@$(node -p "require('./package.json').devDependencies['drizzle-kit']")"

COPY --from=build /app/dist ./dist
COPY --from=build /app/src/database/ ./src/database/
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/drizzle.config.ts ./drizzle.config.ts

# HTTP/Socket.IO port
EXPOSE 4000

CMD ["node", "dist/main"]
