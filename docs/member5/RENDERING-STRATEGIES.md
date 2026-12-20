# Rendering Strategies

| Page | Strategy | Reason |
|---|---|---|
| `/promotions` | SSG | Active promotions are public and benefit from build-time caching |
| `/restaurants/[id]/reviews` | ISR | Review summaries need periodic refresh; `revalidate: 60` |
| `/coupons` | SSR | Personalized coupons require per-request cookie/JWT context and `cache: no-store` |
| `/reviews/new` | CSR | Interactive star form and immediate API feedback |
| `/reviews/me` | CSR | Authenticated personal data and delete actions |
| `/admin` | CSR | Interactive CRUD, moderation, and live log viewing |
