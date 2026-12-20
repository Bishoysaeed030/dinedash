# DineDash: ايه الناقص مقارنة بمتطلبات الدكتور

مبني على فحص الكود في `DineDash-Integrated.zip` (مفيش حاجة اتشغلت فعلياً، فحص كود بس).

## 1. صفحات Next.js (لازم كل عضو عنده CSR + SSR + SSG + ISR)

| العضو | CSR | SSR | SSG | ISR | الحالة |
|---|---|---|---|---|---|
| 1 Restaurants/Menu | `/live`, `/admin` | `/restaurants/[id]` | `/about` | `/restaurants` | تمام |
| 2 Reservations/Tables | `/reservations`, `/tables` | `/tables/[id]` | `/how-reservations-work` (اتضافت) | `/availability` | كان ناقص SSG، اتضاف |
| 3 Orders/Cart | `/cart`, `/orders`, `/order-tracking/[id]` | `/receipt/[id]` (اتضافت) | `/how-ordering-works` (اتضافت) | `/order-now` (اتضافت) | كان فيه CSR بس، اتضافوا التلاتة |
| 4 Delivery/Drivers | `/track` | `/deliveries` | `/how-delivery-works` | `/drivers` | تمام |
| 5 Reviews/Promotions | `/reviews/new`, `/reviews/me` | `/coupons` | `/promotions` | `/restaurants/[id]/reviews` | تمام |

## 2. ناقص لسه (محتاج شغل منكم)

1. **Deployment (15% من الدرجة):** مفيش ولا URL ولا config للنشر. الموجود Dockerfile لـ 6 services بس (menu, restaurant, delivery, driver, review, promotion). ناقص Dockerfile (أو إعداد منصة) لـ: order, cart, reservation, table, auth-service, api-gateway, frontend. وكمان محتاجين MongoDB Atlas بدل الـ docker-compose المحلي، وكل الـ env variables تتحط على المنصة.
2. **Documentation للعضو 3:** مفيش `docs/member3` خالص (Order + Cart). الـ README جوه order-service و cart-service هو الـ README الافتراضي بتاع Nest.
3. **Screenshots:** مفيش صور شغالة لأي عضو (member5 فيه ملف SCREENSHOTS.md بس مش صور). الدكتور طالبها في البند 10 من الـ documentation.
4. **الـ Pipes عند العضو 3:** order-service و cart-service مفيهمش غير `ValidationPipe` global. الأفضل تضيفوا custom pipe (زي `ParseObjectIdPipe` الموجود عند باقي الأعضاء) عشان تبان واضحة في الـ documentation بالاسم والملف.
5. **الكوبونات مش متوصلة بالـ checkout:** `CouponInput` موجود بس مفيش صفحة بتستخدمه، وكمان `CreateOrderDto` ملوش حقل coupon/discount. فالـ Coupons شغالة لوحدها (صفحات Member 5) بس مش بتأثر على سعر الأوردر.
6. **README بتاع الـ integration بيقول صراحة** إن المشروع "not yet installed, built, or run". يعني لازم تعملوا `install-all.bat` ثم `start-all.bat` وتجربوا flow كامل: register → add to cart → order → delivery → review. غالباً هتظهر مشاكل ports/env/JWT_SECRET.
7. **Reservation Service محتاج SERVICE_TOKEN** يتعمل يدوي مرة (خطوة 3 في README الرئيسي). ده لازم يتحط على الـ deployment كمان.
8. **الـ Real-time لازم يتجرب على الـ deployment:** SSE و WebSocket (`/socket.io`) و long polling بيتأثروا بالـ timeouts على بعض المنصات (Vercel serverless مش مناسب للـ WebSocket/SSE الطويل، استخدموا Render/Railway/Fly لـ services دي).

## 3. اللي اتعمل في الـ frontend في النسخة دي

- الـ CSS كان ناقص أغلب الـ classes المستخدمة في الصفحات، وصفحات Member 5 كانت بتستخدم Tailwind من غير ما يكون متثبت. اتعمل design system كامل في `app/globals.css` بيغطي الاتنين من غير dependencies جديدة.
- `layout.tsx` كان فيه `\n` حرفي ظاهر في الـ navbar (bug). اتصلح واتعمل Navbar جديد (`components/Navbar.tsx`) بيعرف المستخدم ويعمل logout، ومنيو Admin بيظهر للـ admin بس.
- زرار **Add to cart** على كل صنف (`components/AddToCartButton.tsx`)، وكان مفيش أي طريقة تضيف أكل للـ cart.
- صفحة المطعم فيها روابط Book a table / Live tables / Reviews.
- صفحات الحجز والترابيزات: dropdown للمطاعم بدل لصق الـ id، ومبقاش لازم لصق token لو المستخدم عامل login.
- `/track` بيفتح من صفحة تتبع الأوردر مباشرة (`/track?orderId=...`).


## تحديث بعد إضافة Documentation للـ Member 3
- تمت إضافة مسودة `docs/member3/DOCUMENTATION.md` من ملفات الكود الحالية. لازم الفريق يراجعها ويضيف Responses حقيقية وURLs/Screenshots بعد التشغيل.
- النواقص التشغيلية المذكورة أعلاه ما زالت تحتاج تنفيذ واختبار: deployment، custom pipes في Member 3، coupon checkout، وصور إثبات حقيقية.

## Additional integrated fixes (source updated)
- Added checkout coupon input and server-side validation through Promotion Service; order documents store subtotal, coupon and discount. Signed `order.created` webhooks record redemption; cancellation rollback is supported.
- Added Order Service custom Mongo ObjectId pipe and tightened order/cart authorization: customer identity comes from JWT, customers can access their own orders/carts only, and order status changes require admin.
- Added Dockerfiles for Order, Cart, Reservation, Table, Auth, API Gateway and Frontend, plus `docs/DEPLOYMENT-GUIDE.md` and `docs/FINAL-READINESS-CHECKLIST.md`.
- Runtime/build verification remains outstanding: dependency installation in this environment timed out and `nest build` could not run because Nest CLI dependencies were not fully installed. Do not mark deployed or fully tested until local CI and online smoke tests pass.
