import type { PromotionRecord } from "@/types/database";

// datetime-local uses wall time in the editor's timezone, not UTC.
export function localInput(timestamp: string | null) {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function savedTimestamp(value: string, original?: string | null) {
  if (!value) return null;
  // Keep seconds and the original offset when editing unrelated fields.
  return original && value === localInput(original) ? original : new Date(value).toISOString();
}

export function offerStatus(promo: PromotionRecord, now: number) {
  if (promo.status !== "published") return promo.status;
  if (promo.ends_at && Date.parse(promo.ends_at) < now) return "expired";
  if (!promo.is_active) return "paused";
  if (promo.starts_at && Date.parse(promo.starts_at) > now) return "scheduled";
  return "live";
}
