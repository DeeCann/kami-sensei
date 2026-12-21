FROM node:20-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:20-alpine AS production

# Polish timezone support for accurate YYYY-MM-DD report dates
RUN apk add --no-cache tzdata
ENV TZ=Europe/Warsaw
ENV NODE_ENV=production

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY config ./config

# Runtime state & outputs mounted from host
RUN mkdir -p /app/data /app/reports

# No EXPOSE — this service has no HTTP server and is never accessible from the web
ENTRYPOINT ["node", "dist/index.js"]
CMD ["run"]
