FROM node:24-bookworm-slim

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/* \
    && npm install --global pnpm@11.19.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build \
    && mkdir -p /app/data \
    && chown -R node:node /app

ENV NODE_ENV=production
USER node
EXPOSE 3000

# Seed also applies migrations and is safe to repeat on container restart.
CMD ["sh", "-c", "pnpm db:seed && exec pnpm start"]
