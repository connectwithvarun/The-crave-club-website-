import { createClient } from "@/lib/supabase/server";

export const metrics = {
  page_view: "Homepage Views",
  menu_view: "Menu Views",
  pdf_download: "PDF Downloads",
  swiggy_click: "Swiggy Clicks",
  zomato_click: "Zomato Clicks",
  whatsapp_click: "WhatsApp Clicks",
} as const;

type Metric = keyof typeof metrics;
export type EventCounts = Record<Metric, number>;

// Called only after owner/manager authorization. Count on the database so
// large histories aren't truncated by the API's row limit.
export async function getEventCounts(): Promise<EventCounts | null> {
  try {
    const db = await createClient();
    const entries = await Promise.all((Object.keys(metrics) as Metric[]).map(async event => {
      const { count, error } = await db.from("analytics_events")
        .select("id", { count: "exact", head: true })
        .eq("event_type", event);
      if (error || count == null) throw new Error("Event count unavailable");
      return [event, count] as const;
    }));
    return Object.fromEntries(entries) as EventCounts;
  } catch {
    return null;
  }
}
