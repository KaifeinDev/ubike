# Stage 1: Build stage
FROM oven/bun:1.3-alpine AS builder

WORKDIR /app

# Accept DATABASE_URL as build argument (only needed for prisma generate)
ARG DATABASE_URL
ENV DATABASE_URL=${DATABASE_URL:-postgresql://dummy:dummy@localhost:5432/dummy?schema=public}

# Copy package files
COPY package.json bun.lockb ./

# Install all dependencies (including devDependencies for build)
RUN bun install --frozen-lockfile

# Copy prisma schema first
COPY server/prisma ./server/prisma

# Generate Prisma Client
# The DATABASE_URL is only used to read the schema, not to connect to the database
RUN bunx prisma generate --schema=./server/prisma/schema.prisma

# Now copy the rest of the source code
COPY . .

# Build the application
RUN bun run build

# Stage 2: Production stage
FROM oven/bun:1.3-alpine AS runner

WORKDIR /app

# Copy package files
COPY package.json bun.lockb ./

# Install production dependencies only
RUN bun install --frozen-lockfile --production

# Copy built application from builder
COPY --from=builder /app/.output ./.output
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Set environment to production
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD bun -e "fetch('http://localhost:3000/api/status').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Start the application
CMD ["bun", "run", ".output/server/index.mjs"]