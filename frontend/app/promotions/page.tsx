// SSG: static/current promotions are cached at build time so the page is fast and resilient.
import { API_URL } from "@/features/reviews-promotions/lib/api";

export const dynamic = "force-static";

type PromotionView = {
  _id: string;
  title: string;
  discountPercent: number;
  endsAt: string;
};

const buildTimeFallback: PromotionView[] = [
  {
    _id: "fallback-lunch-special",
    title: "Lunch Special",
    discountPercent: 15,
    endsAt: "2027-12-31T23:59:59.000Z",
  },
];

export default async function PromotionsPage() {
  let promotions: PromotionView[] = buildTimeFallback;

  try {
    const response = await fetch(`${API_URL}/promotions`, {
      cache: "force-cache",
    });
    if (response.ok) {
      const json = (await response.json()) as { data?: unknown };
      const liveData = json.data ?? json;
      const livePromotions = Array.isArray(liveData)
        ? liveData
        : (liveData as { items?: unknown }).items;
      if (Array.isArray(livePromotions))
        promotions = livePromotions as PromotionView[];
    }
  } catch {
    // Static build remains available if the promotion service is offline.
  }

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="text-3xl font-bold">Current promotions</h1>
      {promotions.length === 0 ? (
        <p className="mt-6 text-gray-500">No active promotions.</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {promotions.map((item) => (
            <article
              key={item._id}
              className="rounded-2xl border p-5 shadow-sm"
            >
              <p className="text-xs uppercase text-orange-600">
                {item.discountPercent}% off
              </p>
              <h2 className="mt-2 text-xl font-bold">{item.title}</h2>
              <p className="mt-2 text-sm text-gray-500">
                Valid through {new Date(item.endsAt).toLocaleDateString()}
              </p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
