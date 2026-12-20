"use client";

// CSR: admin operations are interactive and require a team-issued JWT.
import { FormEvent, useCallback, useEffect, useState } from "react";
import { API_URL } from "@/features/reviews-promotions/lib/api";

type AdminTab =
  "coupons" | "promotions" | "reviews" | "redemptions" | "webhooks";
type AdminRecord = {
  _id?: string;
  code?: string;
  title?: string;
  eventId?: string;
  type?: string;
  status?: string | number;
  description?: string;
  url?: string;
  errorMessage?: string;
  restaurantId?: string;
};

export default function AdminDashboardPage() {
  const [tab, setTab] = useState<AdminTab>("coupons");
  const [items, setItems] = useState<AdminRecord[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  const token = () => {
    const encoded = document.cookie.match(
      /(?:^|; )dinedash_token=([^;]*)/,
    )?.[1];
    return encoded ? decodeURIComponent(encoded) : "";
  };

  const load = useCallback(
    async (selected = tab) => {
      setLoading(true);
      setError("");
      setMessage("");
      const auth = token();
      const paths: Record<AdminTab, string> = {
        coupons: "/coupons",
        promotions: "/promotions",
        reviews: "/reviews?page=1&limit=100&sort=newest",
        redemptions: "/admin/redemptions",
        webhooks: "/promotion/admin/webhooks",
      };
      try {
        const response = await fetch(`${API_URL}${paths[selected]}`, {
          headers: auth ? { Authorization: `Bearer ${auth}` } : {},
        });
        const body = await response.text();
        let json: unknown;
        try {
          json = JSON.parse(body) as unknown;
        } catch {
          throw new Error(
            `API returned a non-JSON response (${response.status}).`,
          );
        }
        const envelope = json as {
          data?: unknown;
          items?: unknown;
          error?: { message?: string };
        };
        if (response.status === 401)
          throw new Error(
            "Admin sign-in required. Authenticate with an admin account to view this section.",
          );
        if (response.status === 403)
          throw new Error("This account does not have admin permission.");
        if (!response.ok)
          throw new Error(
            envelope.error?.message ?? `Request failed (${response.status})`,
          );
        const data = envelope.data ?? envelope.items ?? json;
        const paginated =
          typeof data === "object" && data !== null && "items" in data
            ? (data as { items?: unknown }).items
            : data;
        const list = Array.isArray(paginated)
          ? (paginated as AdminRecord[])
          : [];
        setItems(list);
      } catch (failure) {
        setError(
          failure instanceof Error ? failure.message : "Unable to load data",
        );
      } finally {
        setLoading(false);
      }
    },
    [tab],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load(tab);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, tab]);

  async function createCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const auth = token();
    if (!auth) {
      setError("Admin sign-in required.");
      return;
    }
    const body = {
      code: String(form.get("code")).toUpperCase(),
      description: String(form.get("description") ?? ""),
      type: String(form.get("type")),
      value: Number(form.get("value")),
      minOrderAmount: Number(form.get("minOrderAmount") || 0),
      maxDiscountAmount: Number(form.get("maxDiscountAmount") || 0),
      restaurantId: String(form.get("restaurantId") || "") || undefined,
      startsAt: new Date(String(form.get("startsAt"))).toISOString(),
      expiresAt: new Date(String(form.get("expiresAt"))).toISOString(),
      usageLimit: Number(form.get("usageLimit") || 0),
      perUserLimit: Number(form.get("perUserLimit") || 0),
    };
    const response = await fetch(`${API_URL}/coupons`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${auth}`,
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      setError(
        (await response.json()).error?.message ?? "Unable to create coupon",
      );
      return;
    }
    setMessage("Coupon created.");
    formElement.reset();
    await load("coupons");
  }

  async function createPromotion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const auth = token();
    if (!auth) {
      setError("Admin sign-in required.");
      return;
    }
    const body = {
      title: String(form.get("title")),
      restaurantId: String(form.get("restaurantId")),
      discountPercent: Number(form.get("discountPercent")),
      startsAt: new Date(String(form.get("startsAt"))).toISOString(),
      endsAt: new Date(String(form.get("endsAt"))).toISOString(),
      isActive: true,
    };
    const response = await fetch(`${API_URL}/promotions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${auth}`,
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      setError(
        (await response.json()).error?.message ?? "Unable to create promotion",
      );
      return;
    }
    setMessage("Promotion created.");
    formElement.reset();
    await load("promotions");
  }

  async function deleteItem(path: string, id: string) {
    const auth = token();
    if (!auth) {
      setError("Admin sign-in required.");
      return;
    }
    const response = await fetch(`${API_URL}${path}/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${auth}` },
    });
    if (!response.ok) {
      setError(
        (await response.json()).error?.message ?? "Unable to delete record",
      );
      return;
    }
    setMessage("Record deleted.");
    await load();
  }

  async function setReviewStatus(id: string, status: "visible" | "hidden") {
    const auth = token();
    if (!auth) {
      setError("Admin sign-in required.");
      return;
    }
    const response = await fetch(`${API_URL}/admin/reviews/${id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${auth}`,
      },
      body: JSON.stringify({ status }),
    });
    if (!response.ok) {
      setError(
        (await response.json()).error?.message ??
          "Unable to update review status",
      );
      return;
    }
    setMessage(`Review ${status}.`);
    await load("reviews");
  }

  useEffect(() => {
    const auth = token();
    if (!auth) {
      setAuthorized(false);
      setLoading(false);
      return;
    }

    try {
      const payloadPart = auth.split(".")[1]
        ?.replace(/-/g, "+")
        .replace(/_/g, "/");
      if (!payloadPart) {
        setAuthorized(false);
        setLoading(false);
        return;
      }
      const padded = payloadPart.padEnd(
        payloadPart.length + ((4 - (payloadPart.length % 4)) % 4),
        "=",
      );
      const payload = JSON.parse(atob(padded)) as { role?: string };
      if (payload.role !== "admin") {
        setAuthorized(false);
        setLoading(false);
        return;
      }
      setAuthorized(true);
    } catch {
      setAuthorized(false);
      setLoading(false);
      return;
    }

    const timer = window.setTimeout(() => {
      void load(tab);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, tab]);

  if (loading) {
    return (
      <main className="flex h-screen items-center justify-center">
        <p className="text-zinc-600">Loading admin dashboard…</p>
      </main>
    );
  }

  if (authorized === false) {
    return (
      <main className="flex h-screen items-center justify-center">
        <p className="text-red-600">
          Admin sign-in required. Please authenticate with an admin account.
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-65px)] bg-white p-6 text-zinc-900 sm:p-8">
      <h1 className="text-3xl font-bold">Reviews &amp; Promotions Admin</h1>
      <nav aria-label="Admin sections" className="mt-6 flex flex-wrap gap-2">
        {(
          [
            "coupons",
            "promotions",
            "reviews",
            "redemptions",
            "webhooks",
          ] as AdminTab[]
        ).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            aria-pressed={tab === item}
            className={`rounded-lg border px-4 py-2 font-semibold capitalize ${tab === item ? "border-orange-600 bg-orange-600 text-white" : "border-zinc-300 bg-white text-zinc-800"}`}
          >
            {item}
          </button>
        ))}
      </nav>

      {tab === "coupons" && (
        <form
          onSubmit={createCoupon}
          className="mt-6 grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <input
            name="code"
            required
            placeholder="Code"
            className="rounded border px-3 py-2"
          />
          <input
            name="description"
            placeholder="Description"
            className="rounded border px-3 py-2"
          />
          <select name="type" className="rounded border px-3 py-2">
            <option value="percentage">Percentage</option>
            <option value="fixed">Fixed</option>
          </select>
          <input
            name="value"
            required
            type="number"
            min="0"
            step="0.01"
            placeholder="Value"
            className="rounded border px-3 py-2"
          />
          <input
            name="minOrderAmount"
            type="number"
            min="0"
            step="0.01"
            placeholder="Minimum order"
            className="rounded border px-3 py-2"
          />
          <input
            name="maxDiscountAmount"
            type="number"
            min="0"
            step="0.01"
            placeholder="Maximum discount"
            className="rounded border px-3 py-2"
          />
          <input
            name="restaurantId"
            placeholder="Restaurant ID (optional)"
            className="rounded border px-3 py-2"
          />
          <input
            name="startsAt"
            required
            type="datetime-local"
            className="rounded border px-3 py-2"
          />
          <input
            name="expiresAt"
            required
            type="datetime-local"
            className="rounded border px-3 py-2"
          />
          <input
            name="usageLimit"
            type="number"
            min="0"
            placeholder="Usage limit (0 unlimited)"
            className="rounded border px-3 py-2"
          />
          <input
            name="perUserLimit"
            type="number"
            min="0"
            placeholder="Per-user limit (0 unlimited)"
            className="rounded border px-3 py-2"
          />
          <button className="rounded bg-orange-600 px-4 py-2 font-semibold text-white">
            Create coupon
          </button>
        </form>
      )}

      {tab === "promotions" && (
        <form
          onSubmit={createPromotion}
          className="mt-6 grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <input
            name="title"
            required
            placeholder="Promotion title"
            className="rounded border px-3 py-2"
          />
          <input
            name="restaurantId"
            required
            placeholder="Restaurant ID"
            className="rounded border px-3 py-2"
          />
          <input
            name="discountPercent"
            required
            type="number"
            min="1"
            max="100"
            placeholder="Discount percent"
            className="rounded border px-3 py-2"
          />
          <input
            name="startsAt"
            required
            type="datetime-local"
            className="rounded border px-3 py-2"
          />
          <input
            name="endsAt"
            required
            type="datetime-local"
            className="rounded border px-3 py-2"
          />
          <button className="rounded bg-orange-600 px-4 py-2 font-semibold text-white">
            Create promotion
          </button>
        </form>
      )}

      {loading && (
        <p role="status" className="mt-6 text-zinc-600">
          Loading {tab}…
        </p>
      )}
      {error && (
        <p role="alert" className="mt-6 text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mt-6 text-green-700">
          {message}
        </p>
      )}
      {!loading && !error && items.length === 0 && (
        <p className="mt-6 text-zinc-600">No {tab} found.</p>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b">
                <th className="p-3">Record</th>
                <th className="p-3">Details</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={item._id ?? index} className="border-b">
                  <td className="p-3 font-medium">
                    {item.code ??
                      item.title ??
                      item.eventId ??
                      item._id ??
                      item.type ??
                      "Record"}
                  </td>
                  <td className="p-3 text-sm text-zinc-700">
                    {item.description ??
                      item.url ??
                      item.errorMessage ??
                      item.status ??
                      item.restaurantId ??
                      ""}
                  </td>
                  <td className="p-3">
                    {tab === "coupons" && item._id && (
                      <button
                        type="button"
                        onClick={() =>
                          void deleteItem("/coupons", item._id as string)
                        }
                        className="text-red-700"
                      >
                        Delete
                      </button>
                    )}
                    {tab === "reviews" && item._id && (
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            void setReviewStatus(item._id as string, "visible")
                          }
                          className="text-green-700"
                        >
                          Show
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void setReviewStatus(item._id as string, "hidden")
                          }
                          className="text-red-700"
                        >
                          Hide
                        </button>
                      </div>
                    )}
                    {tab === "promotions" && item._id && (
                      <button
                        type="button"
                        onClick={() =>
                          void deleteItem("/promotions", item._id as string)
                        }
                        className="text-red-700"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
