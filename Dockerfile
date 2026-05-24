# Stage 1: build UI
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: runtime
FROM node:20-alpine AS runtime
RUN apk add --no-cache ffmpeg
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src ./src
COPY tsconfig.json ./

RUN mkdir -p data/queue data/output data/memory data/logs data/analytics data/live data/seasons data/publishing

ENV NODE_ENV=production
ENV PORT=4173

EXPOSE 4173

CMD ["npm", "run", "preview"]
