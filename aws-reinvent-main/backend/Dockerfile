# Production image for the re:Invent Mysuru API
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production PORT=5000
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Amazon DocumentDB certificate bundle (used only when MONGO_URI has tls=true&tlsCAFile=/app/certs/global-bundle.pem)
RUN mkdir -p /app/certs \
 && wget -q -O /app/certs/global-bundle.pem https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem || true

USER node
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/health/live || exit 1
CMD ["node", "server.js"]
