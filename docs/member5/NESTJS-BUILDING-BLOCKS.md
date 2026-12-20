# NestJS Building Blocks

Line numbers are references to the current workspace after implementation.

| Block | Review Service exact file and line | Promotion Service exact file and line |
|---|---|---|
| Root module | `src/app.module.ts:25` | `src/app.module.ts:29` |
| Health / readiness | `src/health.controller.ts:7` | `src/health.controller.ts:6` |
| Feature controllers | `src/reviews/reviews.controller.ts:16`, `src/webhooks/webhooks.controller.ts:10` | `src/coupons/coupons.controller.ts:15`, `src/promotions/promotions.controller.ts:10`, `src/redemptions/redemptions.controller.ts:10`, `src/webhooks/webhooks.controller.ts:11` |
| Feature services | `src/reviews/reviews.service.ts:15`, `src/webhooks/webhooks.service.ts:18` | `src/coupons/coupons.service.ts:9`, `src/promotions/promotions.service.ts:8`, `src/webhooks/webhooks.service.ts:18` |
| DTOs | `src/reviews/dto/create-review.dto.ts:3`, `src/reviews/dto/update-review.dto.ts:3`, `src/reviews/dto/review-status.dto.ts:3`, `src/webhooks/dto/webhook-event.dto.ts:6` | `src/coupons/dto/create-coupon.dto.ts:3`, `src/coupons/dto/validate-coupon.dto.ts:4`, `src/promotions/dto/create-promotion.dto.ts:5`, `src/webhooks/dto/webhook-event.dto.ts:6` |
| Object ID pipe | `src/common/pipes/parse-object-id.pipe.ts:4` | `src/common/pipes/parse-object-id.pipe.ts:4` |
| Pagination pipe | `src/common/pipes/parse-pagination.pipe.ts:8` (applied to `/api/reviews`) | `src/common/pipes/parse-pagination.pipe.ts:6` (applied to coupons, promotions, and redemptions) |
| Custom pipe | No uppercase pipe needed for review records | `src/common/pipes/uppercase-code.pipe.ts:3` |
| JWT guard | `src/common/guards/jwt-auth.guard.ts:4` | `src/common/guards/jwt-auth.guard.ts:4` |
| Roles guard and decorator | `src/common/guards/roles.guard.ts:5`, `src/common/decorators/roles.decorator.ts` | `src/common/guards/roles.guard.ts:6`, `src/common/decorators/roles.decorator.ts` |
| Webhook signature guard | `src/common/guards/webhook-signature.guard.ts:9` | `src/common/guards/webhook-signature.guard.ts:9` |
| JWT strategy | `src/common/auth/jwt.strategy.ts:6` | `src/common/auth/jwt.strategy.ts:7` |
| Logging interceptor | `src/common/interceptors/logging.interceptor.ts:4` | `src/common/interceptors/logging.interceptor.ts:4` |
| Response interceptor | `src/common/interceptors/response-transform.interceptor.ts:4` | `src/common/interceptors/response-transform.interceptor.ts:4` |
| HTTP exception filter | `src/common/filters/http-exception.filter.ts:3` | `src/common/filters/http-exception.filter.ts:3` |
| Current-user / Roles decorators | `src/common/decorators/current-user.decorator.ts`, `src/common/decorators/roles.decorator.ts` | `src/common/decorators/current-user.decorator.ts`, `src/common/decorators/roles.decorator.ts` |
| Raw HTTP bootstrap | `src/main.ts: rawBody: true and explicit CORS` | `src/main.ts: rawBody: true and explicit CORS` |
| Global pipe/interceptor registration | `src/main.ts:17-18` | `src/main.ts:17-18` |
| Explicit listen/CORS | `src/main.ts:15,23` | `src/main.ts:15,23` |

## Verification

Run the local line-reference generation with `Select-String`/grep and recheck this table after significant refactors. The referenced classes must remain in the listed files so the professor can locate each required block quickly.
