# Final CS425 Readiness Checklist

This repository is source-prepared, not proof of deployment or live runtime testing. Complete every item before presentation.

- [ ] `npm ci` + `npm run build` succeeds in all 12 app folders (10 NestJS services, Auth, Gateway, Frontend).
- [ ] All 10 service Mongo URIs target unique database names and each app connects online.
- [ ] Register/Login/JWT and role restrictions tested with customer and admin accounts.
- [ ] Each member demonstrates their own 2 services, their unique realtime lab method, and integration with a teammate.
- [ ] Rendering demo confirms CSR, SSR, SSG and ISR behavior on the actual pages; document evidence.
- [ ] Test Order checkout with and without coupon; verify subtotal/discount/total in Mongo and response.
- [ ] Test service status changes and ownership/role restrictions; ensure customers cannot update another user's orders or admin-only resources.
- [ ] Online URL for every service, Gateway and frontend is reachable during discussion.
- [ ] Add screenshots of actual working pages, API requests/responses and realtime tests; do not use mock screenshots.
- [ ] Add individual member API tables, schema, component file references, event flows, deployment URLs and local test steps.
