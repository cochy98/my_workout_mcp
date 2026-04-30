# Stage 1: build TypeScript
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src/ ./src/
RUN npm run build

# Stage 2: runtime (solo dipendenze production + dist compilato)
FROM node:20-alpine AS runner
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist

# Il container rimane in vita; il processo MCP viene avviato
# tramite "docker exec -i my_workout_mcp node dist/index.js"
CMD ["tail", "-f", "/dev/null"]
