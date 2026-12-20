FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --legacy-peer-deps
COPY . .
RUN npm run build

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S dinedash && adduser -S dinedash -G dinedash
COPY --from=build --chown=dinedash:dinedash /app/package*.json ./
COPY --from=build --chown=dinedash:dinedash /app/node_modules ./node_modules
COPY --from=build --chown=dinedash:dinedash /app/dist ./dist
USER dinedash
EXPOSE 3002
CMD ["node", "dist/src/main.js"]
