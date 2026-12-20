// ISR: restaurant reviews refresh every 60 seconds while request parameters add interactive pagination and sorting.
import { API_URL } from "@/features/reviews-promotions/lib/api";

export const revalidate = 60;

type ReviewView = {
  _id: string;
  rating: number;
  title?: string;
  comment?: string;
};

export default async function RestaurantReviewsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string; limit?: string; sort?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const page = Math.max(1, Number(query.page || 1) || 1);
  const limit = 10;
  const sort = ["newest", "oldest", "highest", "lowest"].includes(
    query.sort ?? "",
  )
    ? query.sort!
    : "newest";

  let reviews: { items?: ReviewView[]; total?: number; pages?: number } = {};
  let summary: {
    average?: number;
    count?: number;
    distribution?: Record<number, number>;
  } = {};
  let error = "";

  try {
    const [reviewsResponse, summaryResponse] = await Promise.all([
      fetch(
        `${API_URL}/reviews?restaurantId=${encodeURIComponent(id)}&page=${page}&limit=${limit}&sort=${sort}`,
        { next: { revalidate: 60 } },
      ),
      fetch(`${API_URL}/reviews/restaurant/${encodeURIComponent(id)}/summary`, {
        next: { revalidate: 60 },
      }),
    ]);
    if (!reviewsResponse.ok || !summaryResponse.ok)
      throw new Error("Unable to load restaurant reviews.");
    const reviewsJson = (await reviewsResponse.json()) as { data?: unknown };
    const summaryJson = (await summaryResponse.json()) as { data?: unknown };
    reviews = (reviewsJson.data ?? reviewsJson) as typeof reviews;
    summary = (summaryJson.data ?? summaryJson) as typeof summary;
  } catch (failure) {
    error =
      failure instanceof Error
        ? failure.message
        : "Unable to load restaurant reviews.";
  }

  const totalPages = Math.max(1, reviews.pages ?? 1);

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="text-3xl font-bold">Restaurant reviews</h1>
      {error ? (
        <p role="alert" className="mt-6 text-red-700">
          {error}
        </p>
      ) : (
        <>
          <div className="mt-4 rounded-2xl bg-orange-50 p-5">
            <strong className="text-2xl">★ {summary.average ?? 0}</strong>
            <span className="ml-2">from {summary.count ?? 0} reviews</span>
            {[5, 4, 3, 2, 1].map((rating) => (
              <div
                key={rating}
                className="mt-2 flex items-center gap-2 text-sm"
              >
                <span className="w-6">{rating}★</span>
                <div className="h-2 flex-1 rounded bg-white">
                  <div
                    className="h-2 rounded bg-orange-500"
                    style={{
                      width: `${summary.count ? ((summary.distribution?.[rating] ?? 0) / summary.count) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            <p className="text-sm text-zinc-600">
              Page {page} of {totalPages}
            </p>
            <form method="get" className="flex items-center gap-2">
              <label htmlFor="sort" className="text-sm font-semibold">
                Sort
              </label>
              <select
                id="sort"
                name="sort"
                defaultValue={sort}
                className="rounded border px-3 py-2"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="highest">Highest rating</option>
                <option value="lowest">Lowest rating</option>
              </select>
              <button className="rounded bg-orange-600 px-3 py-2 text-white">
                Apply
              </button>
            </form>
          </div>

          {reviews.items?.length ? (
            <div className="mt-6 grid gap-4">
              {reviews.items.map((review) => (
                <article key={review._id} className="rounded-2xl border p-5">
                  <p className="font-bold">
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </p>
                  <h2 className="mt-2 text-lg font-semibold">{review.title}</h2>
                  <p>{review.comment}</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-6 text-zinc-600">
              No reviews have been posted for this restaurant.
            </p>
          )}

          <nav className="mt-6 flex gap-3" aria-label="Review pages">
            {page > 1 && (
              <a
                className="rounded border px-4 py-2"
                href={`?page=${page - 1}&sort=${sort}`}
              >
                Previous
              </a>
            )}
            {page < totalPages && (
              <a
                className="rounded border px-4 py-2"
                href={`?page=${page + 1}&sort=${sort}`}
              >
                Next
              </a>
            )}
          </nav>
        </>
      )}
    </main>
  );
}
