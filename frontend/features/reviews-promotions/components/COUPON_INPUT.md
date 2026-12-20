# CouponInput

`CouponInput` is a self-contained client component in `components/CouponInput.tsx`. It validates a coupon through `POST /coupons/validate` and exposes applied/removed callbacks.

```tsx
import CouponInput from '@/features/reviews-promotions/components/CouponInput';

<CouponInput
  restaurantId="restaurant-001"
  subtotal={50}
  token={optionalBearerToken}
  onApplied={(discountAmount, code) => {
    console.log(code, discountAmount);
  }}
  onRemoved={() => console.log('Coupon removed')}
/>
```

## Props

| Prop | Type | Required | Description |
|---|---|---|---|
| `restaurantId` | `string` | yes | Restaurant the cart belongs to |
| `subtotal` | `number` | yes | Pre-discount order subtotal |
| `onApplied` | `(discountAmount: number, code: string) => void` | no | Called after successful validation |
| `onRemoved` | `() => void` | no | Called after the coupon is removed |
| `token` | `string` | no | Optional Bearer token for an authenticated parent flow |

The component can be embedded in any authenticated checkout or order page that supplies the restaurant, subtotal, and Bearer token.
