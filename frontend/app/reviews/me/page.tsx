// CSR: this page reads the authenticated user's reviews and supports edit/delete actions.
"use client";

import { useEffect, useState } from "react";
import { API_URL } from "@/features/reviews-promotions/lib/api";

type ReviewView = {
  _id: string;
  rating: number;
  title?: string;
  comment?: string;
};

export default function MyReviewsPage() {
  const [items, setItems] = useState<ReviewView[]>([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ rating: 5, comment: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = document.cookie.match(/(?:^|; )dinedash_token=([^;]*)/)?.[1];
    fetch(`${API_URL}/reviews/me`, {
      headers: token
        ? { Authorization: `Bearer ${decodeURIComponent(token)}` }
        : {},
    })
      .then(async (response) => {
        const json = (await response.json()) as {
          data?: unknown;
          error?: { message?: string };
        };
        if (!response.ok)
          throw new Error(json.error?.message ?? "Unable to load reviews");
        const data = json.data ?? json;
        setItems(Array.isArray(data) ? (data as ReviewView[]) : []);
      })
      .catch((failure: Error) => setError(failure.message))
      .finally(() => setLoading(false));
  }, []);

  async function remove(id: string) {
    const token = document.cookie.match(/(?:^|; )dinedash_token=([^;]*)/)?.[1];
    if (!token) {
      setError("Sign in to delete this review.");
      return;
    }
    const response = await fetch(`${API_URL}/reviews/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${decodeURIComponent(token)}` },
    });
    if (!response.ok) {
      const json = await response.json();
      setError(json.error?.message ?? "Unable to delete review");
      return;
    }
    setItems((current) => current.filter((review) => review._id !== id));
  }

  async function save(id: string) {
    const token = document.cookie.match(/(?:^|; )dinedash_token=([^;]*)/)?.[1];
    if (!token) {
      setError("Sign in to edit this review.");
      return;
    }
    const response = await fetch(`${API_URL}/reviews/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${decodeURIComponent(token)}`,
      },
      body: JSON.stringify({ rating: draft.rating, comment: draft.comment }),
    });
    if (!response.ok) {
      const json = await response.json();
      setError(json.error?.message ?? "Unable to edit review");
      return;
    }
    const json = await response.json();
    const updated = json.data ?? json;
    setItems((current) =>
      current.map((review) => (review._id === id ? updated : review)),
    );
    setEditing(null);
  }

  if (loading)
    return <p className="text-center py-4">Loading your reviews...</p>;
  if (error) return <p className="text-center py-4 text-red-600">{error}</p>;
  if (items.length === 0)
    return (
      <p className="text-center py-4">You have not written any reviews yet.</p>
    );

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="text-3xl font-bold">My reviews</h1>
      <div className="mt-6 space-y-4">
        {items.map((review) => (
          <article key={review._id} className="rounded-xl border p-4">
            {editing === review._id ? (
              <div className="space-y-3">
                <label className="block text-sm font-semibold">
                  Rating
                  <select
                    value={draft.rating}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        rating: Number(event.target.value),
                      }))
                    }
                    className="ml-2 rounded border px-2 py-1"
                  >
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <option key={rating} value={rating}>
                        {rating} star{rating === 1 ? "" : "s"}
                      </option>
                    ))}
                  </select>
                </label>
                <textarea
                  value={draft.comment}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      comment: event.target.value,
                    }))
                  }
                  rows={4}
                  className="w-full rounded border px-3 py-2"
                />
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => void save(review._id)}
                    className="rounded bg-orange-600 px-4 py-2 text-white"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="rounded border px-4 py-2"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <strong>
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </strong>
                <h2 className="mt-1 font-bold">{review.title}</h2>
                <p>{review.comment}</p>
                <div className="mt-3 flex gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(review._id);
                      setDraft({
                        rating: review.rating,
                        comment: review.comment ?? "",
                      });
                    }}
                    className="text-sm text-orange-700"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(review._id)}
                    className="text-sm text-red-600"
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
