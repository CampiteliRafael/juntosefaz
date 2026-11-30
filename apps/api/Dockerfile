FROM node:26.13.1-bookworm-slim

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /workspace

RUN corepack enable && corepack prepare pnpm@12.18.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json

RUN pnpm install --frozen-lockfile --prod=false

COPY . .

RUN pnpm --filter @juntosefaz/api prisma:generate \
    && pnpm --filter @juntosefaz/api build

EXPOSE 3001

CMD ["pnpm", "--filter", "@juntosefaz/api", "start:prod"]
