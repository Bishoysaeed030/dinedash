"use client";

import { useState } from "react";
import { API_URL } from "../lib/api";

export interface CouponInputProps {
  restaurantId: string;
  subtotal: number;
  onApplied?: (discount: number, code: string) => void;
  onRemoved?: () => void;
  token?: string;
}

export default function CouponInput({
  restaurantId,
  subtotal,
  onApplied,
  onRemoved,
  token,
}: CouponInputProps) {
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  async function apply() {
    setMessage("");
    try {
      const encodedCookieToken = document.cookie
        .match(/(?:^|; )dinedash_token=([^;]*)/)?.[1];
      const authToken = token ??
        (encodedCookieToken ? decodeURIComponent(encodedCookieToken) : "");

      if (!authToken) {
        throw new Error("Sign in with a DineDash user token before applying a coupon.");
      }

      const response = await fetch(`${API_URL}/coupons/validate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          restaurantId,
          subtotal,
        }),
      });
      const json = (await response.json()) as {
        data?: { valid?: boolean; reason?: string; discountAmount?: number };
        error?: { message?: string };
        valid?: boolean;
        reason?: string;
        discountAmount?: number;
      };

      if (response.status === 401) {
        throw new Error("Your session expired. Sign in again before applying a coupon.");
      }
      if (response.status === 403) {
        throw new Error("This account cannot validate coupons.");
      }
      if (!response.ok) {
        throw new Error(json.error?.message ?? "Unable to validate coupon.");
      }

      const data = json.data ?? json;
      if (!data.valid) {
        throw new Error(data.reason ?? "Coupon is not valid.");
      }
      setApplied(code.trim().toUpperCase());
      onApplied?.(data.discountAmount ?? 0, code.trim().toUpperCase());
    } catch (error: unknown) {
      setMessage(
        error instanceof Error ? error.message : "Unable to apply coupon",
      );
    }
  }
  function remove() {
    setApplied(null);
    setCode("");
    setMessage("Coupon removed");
    onRemoved?.();
  }
  return (
    <div className="rounded-xl border p-4">
      <label className="block text-sm font-semibold">Coupon code</label>
      <div className="mt-2 flex gap-2">
        <input
          className="min-w-0 flex-1 rounded-lg border px-3 py-2"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="WELCOME10"
          disabled={!!applied}
        />
        <button
          type="button"
          onClick={applied ? remove : apply}
          className="rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white"
        >
          {applied ? "Remove" : "Apply"}
        </button>
      </div>
      {message && <p className="mt-2 text-sm">{message}</p>}
    </div>
  );
}
