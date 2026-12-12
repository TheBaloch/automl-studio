# Dockerfile (frontend)
# Recipe for the frontend container. It uses a "multi-stage build":
#   stage 1 (build)  has all the tools: installs packages and runs `next build`
#   stage 2 (run)    starts fresh and copies in ONLY the finished app
# The tools from stage 1 are thrown away, so the final image is much smaller.

# ---------- Stage 1: build ----------
# Node 24 is the current long-term-support version.
FROM node:24-slim AS build
WORKDIR /app

# Install packages first, copying only the package files (same caching trick
# as the backend: code changes don't force a reinstall).
# `npm ci` installs the exact versions in package-lock.json.
COPY package.json package-lock.json ./
RUN npm ci

# Copy the code and build the production version of the site.
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- Stage 2: run ----------
FROM node:24-slim AS run
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# The standalone server (server.js + the few packages it needs), then the
# CSS/JS files the browser downloads, which standalone leaves out on purpose.
# --chown hands the files to the "node" user that the base image already has.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static

# Don't run as root.
USER node

EXPOSE 3000
CMD ["node", "server.js"]
