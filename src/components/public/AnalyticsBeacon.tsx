"use client";

import { useEffect, useRef } from "react";

export type AnalyticsEventType =
  | "page_view"
  | "menu_view"
  | "category_click"
  | "menu_search"
  | "product_view"
  | "pdf_download"
  | "swiggy_click"
  | "zomato_click"
  | "whatsapp_click";

export async function trackEvent(
  eventType: AnalyticsEventType,
  path: string,
  label?: string
) {
  try {
    const response = await fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event_type: eventType, path, label }),
      keepalive: true,
    });
    return response.ok && (await response.json()).recorded === true;
  } catch {
    return false;
  }
}

export function AnalyticsBeacon({
  eventType = "page_view",
  path,
  label,
}: {
  eventType?: AnalyticsEventType;
  path: string;
  label?: string;
}) {
  const last = useRef<string | null>(null);
  useEffect(() => {
    // React can re-run an effect on the same mount in development.
    const key = JSON.stringify([eventType, path, label]);
    if (last.current === key) return;
    last.current = key;
    void trackEvent(eventType, path, label);
  }, [eventType, path, label]);

  return null;
}
