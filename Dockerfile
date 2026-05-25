# ---- Base Stage ----
FROM node:20-alpine AS base
WORKDIR /app

# ---- Dependencies Stage ----
FROM base AS dependencies
# mediasoup requires python and build tools to compile native addons
RUN apk add --no-cache python3 py3-pip make g++ linux-headers
# Copy package files from the server directory
COPY server/package.json server/package-lock.json ./
# Install all dependencies (including devDependencies needed for build)
RUN npm ci

# ---- Build Stage ----
FROM base AS build
# Copy dependencies from the previous stage
COPY --from=dependencies /app/node_modules ./node_modules
# Copy the rest of the server code
COPY server/ ./
# Build the NestJS application
RUN npm run build
# Remove devDependencies to keep the final image clean and small
RUN npm prune --omit=dev

# ---- Production Stage ----
FROM base AS production
# Set NODE_ENV to production
ENV NODE_ENV=production

# Install runtime dependencies for mediasoup (libstdc++ is usually required on alpine)
RUN apk add --no-cache libstdc++

# Copy only the necessary files from the build stage
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json

# Expose the application port (defaults to 3000/5000 usually)
EXPOSE 5000

# Start the application
CMD ["npm", "run", "start"]