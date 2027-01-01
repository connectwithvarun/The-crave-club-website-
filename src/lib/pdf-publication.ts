import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { isMenuPdf, readPublication, validMenuPath } from "./pdf-menu";

export async function currentPublication() {
  if (!isSupabaseServerConfigured()) return readPublication();
  const db = await createClient();
  const { data, error } = await db.from("pdf_menu_versions")
    .select("version_number,storage_path,label,config_snapshot")
    .order("version_number", { ascending: false }).limit(1);
  if (error) throw new Error("Cannot read the published menu");
  return readPublication(data[0]);
}

export async function getStoredPdf(path: string) {
  if (!validMenuPath(path)) return null;
  const db = await createClient();
  const { data, error } = await db.storage.from("crave-media").download(path, {}, { cache: "no-store" });
  return !error && data && await isMenuPdf(data) ? data : null;
}
