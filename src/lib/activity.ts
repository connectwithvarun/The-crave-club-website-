import { createClient } from "@/lib/supabase/server";

export interface Activity {
  id: string;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: { label?: string; fields?: string[]; changes?: Record<string, unknown[]> };
  created_at: string;
}

export async function getActivity(page: number, size: number) {
  try {
    const db = await createClient();
    const offset = (page - 1) * size;
    const { data, error } = await db.from("audit_logs")
      .select("id,actor_email,action,entity_type,entity_id,details,created_at")
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(offset, offset + size);
    if (error || !data) return null;
    return { rows: data.slice(0, size) as Activity[], more: data.length > size };
  } catch {
    return null;
  }
}
