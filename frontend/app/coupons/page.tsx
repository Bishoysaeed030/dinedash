// SSR: personalized coupon data is fetched on every request and never cached.
import { cookies } from "next/headers";
import { API_URL } from "@/features/reviews-promotions/lib/api";

type Coupon = {
  _id: string;
  code: string;
  description?: string;
  type: "percentage" | "fixed";
  value: number;
  expiresAt: string;
};

export default async function CouponsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("dinedash_token")?.value;

  if (!token) {
    return (
      <main className="mx-auto min-h-[calc(100vh-65px)] max-w-5xl bg-white p-6 text-zinc-900">
        <h1 className="text-3xl font-bold">Available coupons</h1>
        <p className="mt-6 text-zinc-700">
          Sign in to see coupons available for your account.
        </p>
      </main>
    );
  }

  let coupons: Coupon[] = [];
  let loadError = "";

  try {
    const response = await fetch(`${API_URL}/coupons/available`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await response.json();

    if (response.status === 401) {
      loadError =
        "Your session has expired. Sign in again to view available coupons.";
    } else if (!response.ok) {
      loadError = json.error?.message ?? "Unable to load available coupons.";
    } else {
      const data = json.data ?? json;
      coupons = Array.isArray(data) ? data : [];
    }
  } catch {
    loadError = "The coupon service is unavailable right now.";
  }

  return (
    <main className="mx-auto min-h-[calc(100vh-65px)] max-w-5xl bg-white p-6 text-zinc-900">
      <h1 className="text-3xl font-bold">Available coupons</h1>
      {loadError ? (
        <p role="alert" className="mt-6 text-red-700">
          {loadError}
        </p>
      ) : coupons.length === 0 ? (
        <p className="mt-6 text-zinc-600">
          No coupons are currently available.
        </p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {coupons.map((coupon) => (
            <article
              key={coupon._id}
              className="rounded-xl border border-zinc-200 p-5"
            >
              <p className="text-2xl font-black text-orange-600">
                {coupon.code}
              </p>
              <p className="mt-2 text-zinc-800">{coupon.description}</p>
              <p className="mt-2 text-sm text-zinc-600">
                {coupon.type === "percentage"
                  ? `${coupon.value}% off`
                  : `$${coupon.value} off`}
              </p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
