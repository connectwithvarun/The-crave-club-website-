import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

const analyticsSchema = z.object({
  event_type: z.enum([
    "page_view",
    "menu_view",
    "category_click",
    "menu_search",
    "product_view",
    "pdf_download",
    "swiggy_click",
    "zomato_click",
    "whatsapp_click",
  ]),
  path: z.string().max(200).optional(),
  label: z.string().max(120).optional(),
});

export async function POST(request: Request) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json({ recorded: false, reason: "not_configured" }, { status: 503 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = analyticsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ recorded: false, error: "Invalid event" }, { status: 400 });
    }

    const supabase = await createClient();
    const { error } = await supabase.from("analytics_events").insert({
      event_type: parsed.data.event_type,
      path: parsed.data.path ?? null,
      label: parsed.data.label ?? null,
      metadata: {},
    });

    if (error) return NextResponse.json({ recorded: false }, { status: 503 });
    return NextResponse.json({ recorded: true });
  } catch {
    return NextResponse.json({ recorded: false }, { status: 503 });
  }
}
