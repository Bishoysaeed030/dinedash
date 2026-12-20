# Multi-service image: contains the gateway, auth and the 10 services. Which ones run is chosen at RUNTIME
# with env vars (SERVICES / ROUTES / GATEWAY / PREFIX__VAR), so one Dockerfile serves all 4 bundle containers.
# See deploy/README.md.
FROM node:22-alpine AS build
WORKDIR /repo
COPY api-gateway ./api-gateway
COPY auth-service ./auth-service
COPY services ./services
COPY deploy ./deploy
RUN set -e; for d in api-gateway auth-service services/*; do \
      cd /repo/$d; \
      npm ci --legacy-peer-deps --no-audit --no-fund; \
      if grep -q '"build"' package.json; then npm run build; fi; \
      npm prune --omit=dev --legacy-peer-deps; \
    done

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /repo
COPY --from=build /repo /repo
RUN chmod +x /repo/deploy/start-bundle.sh
EXPOSE 8080
ENV PORT=8080
CMD ["/repo/deploy/start-bundle.sh"]
