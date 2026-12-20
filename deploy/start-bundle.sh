#!/bin/sh
# Starts several services inside one container.
# SERVICES="dir:port:PREFIX,..."  e.g. "services/cart-service:3003:CART,services/order-service:3004:ORDER"
# Per-service variables are given as PREFIX__NAME (e.g. CART__MONGO_URI) and exported as NAME for that service only.
# GATEWAY=1 runs api-gateway on $PORT (public); otherwise router.js (ROUTES) listens on $PORT.
R="${REPO_DIR:-/repo}"; cd "$R"
for spec in $(echo "$SERVICES" | tr ',' ' '); do
  dir=$(echo "$spec" | cut -d: -f1); port=$(echo "$spec" | cut -d: -f2); pre=$(echo "$spec" | cut -d: -f3)
  (
    for kv in $(env | grep "^${pre}__" | cut -d= -f1); do
      name=${kv#${pre}__}; export "$name"="$(printenv "$kv")"
    done
    export PORT="$port"
    cd "$dir"
    if [ -f dist/src/main.js ]; then exec node dist/src/main.js; else exec node dist/main.js; fi
  ) &
done
if [ "$GATEWAY" = "1" ]; then
  cd "$R/api-gateway" && exec node src/server.js
else
  exec node "$R/deploy/router.js"
fi
