"use client";

// CSR: review submission is interactive and requires client-side auth, validation, and API feedback.
import { FormEvent, useEffect, useState } from "react";
import { API_URL } from "@/features/reviews-promotions/lib/api";

type EligibleOrder = { orderId: string; restaurantId: string };

export default function NewReviewPage() {
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [eligibleOrders, setEligibleOrders] = useState<EligibleOrder[]>([]);

  useEffect(() => {
    const token = document.cookie.match(/(?:^|; )dinedash_token=([^;]*)/)?.[1];
    if (!token) return;
    fetch(`${API_URL}/reviews/eligible/me`, {
      headers: { Authorization: `Bearer ${decodeURIComponent(token)}` },
    })
      .then(async (response) => {
        if (!response.ok) return;
        const json = await response.json();
        setEligibleOrders(json.data ?? json ?? []);
      })
      .catch(() => setEligibleOrders([]));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const token = document.cookie.match(/(?:^|; )dinedash_token=([^;]*)/)?.[1];
    if (!token) {
      setMessage(
        "Sign in to your DineDash account before submitting a review.",
      );
      return;
    }

    setLoading(true);
    const form = new FormData(event.currentTarget);
    const selectedOrder = eligibleOrders.find(
      (order) => order.orderId === form.get("orderId"),
    );
    try {
      const response = await fetch(`${API_URL}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${decodeURIComponent(token)}`,
        },
        body: JSON.stringify({
          restaurantId: selectedOrder?.restaurantId ?? form.get("restaurantId"),
          orderId: form.get("orderId") || undefined,
          rating,
          title: form.get("title"),
          comment: form.get("comment"),
        }),
      });
      const json = await response.json();
      if (!response.ok)
        throw new Error(json.error?.message ?? "Unable to submit review");
      setMessage("Review submitted successfully.");
    } catch (error: unknown) {
      setMessage(
        error instanceof Error ? error.message : "Unable to submit review",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl bg-white p-6 text-zinc-900">
      <h1 className="text-3xl font-bold">Write a review</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {eligibleOrders.length > 0 ? (
          <label className="block text-sm font-semibold">
            Eligible order
            <select
              name="orderId"
              className="mt-1 block w-full rounded-lg border px-3 py-2"
            >
              <option value="">Choose an eligible order (optional)</option>
              {eligibleOrders.map((order) => (
                <option key={order.orderId} value={order.orderId}>
                  Order {order.orderId} — {order.restaurantId}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <input
            name="orderId"
            placeholder="Eligible order ID (optional)"
            className="w-full rounded-lg border px-3 py-2"
          />
        )}
        <input
          name="restaurantId"
          required
          placeholder="Restaurant ID"
          className="w-full rounded-lg border px-3 py-2"
        />
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Your rating</legend>
          <div role="group" aria-label="Choose a star rating">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                type="button"
                key={value}
                aria-label={`${value} star${value === 1 ? "" : "s"}`}
                aria-pressed={rating === value}
                onClick={() => setRating(value)}
                className={`mr-1 rounded px-1 text-3xl ${value <= rating ? "text-orange-500" : "text-zinc-400"}`}
              >
                {value <= rating ? "★" : "☆"}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="mt-1 text-sm text-zinc-600">
            Selected rating: {rating} out of 5 stars
          </p>
        </fieldset>
        <input
          name="title"
          required
          maxLength={120}
          placeholder="Review title"
          className="w-full rounded-lg border px-3 py-2"
        />
        <textarea
          name="comment"
          required
          maxLength={2000}
          rows={5}
          placeholder="Share your experience"
          className="w-full rounded-lg border px-3 py-2"
        />
        <button
          disabled={loading}
          className="rounded-lg bg-orange-600 px-5 py-3 font-semibold text-white disabled:opacity-60"
        >
          {loading ? "Submitting…" : "Submit review"}
        </button>
        {message && (
          <p role="status" className="text-sm text-zinc-700">
            {message}
          </p>
        )}
      </form>
    </main>
  );
}
