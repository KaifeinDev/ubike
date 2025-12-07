FROM node:22.14.0-alpine AS base

RUN mkdir -p /app
COPY . /app
WORKDIR /app

RUN curl -fsSL https://bun.sh/install | bash && ~/.bun/bin/bun install --frozen;
RUN ~/.bun/bin/bun run build;

FROM oven/bun:1.2.2 AS dev
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
CMD ["bun", "run", "dev"]

EXPOSE 3000