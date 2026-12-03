# Stage 1: Build frontend assets (client + SSR)
FROM node:22-slim AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json vite.config.ts components.json ./
COPY resources/ ./resources/
RUN npm run build:ssr

# Stage 2: Build Go binary
FROM golang:1.27 AS backend
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
COPY --from=frontend /app/public/build ./public/build
RUN CGO_ENABLED=0 go build -o /shipyard .

# Stage 3: Runtime image (Go binary + Node for optional SSR)
FROM node:22-slim
WORKDIR /app
COPY --from=backend /shipyard /usr/local/bin/shipyard
COPY --from=frontend /app/public ./public
COPY --from=frontend /app/bootstrap/ssr ./bootstrap/ssr
COPY .env.example ./.env.example
RUN mkdir -p storage/app/private storage/app/public storage/framework/sessions storage/logs

EXPOSE 8000 8080 13714
CMD ["shipyard"]
