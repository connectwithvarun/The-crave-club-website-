"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { currentPublication, getStoredPdf } from "@/lib/pdf-publication";
import { pdfName, validMenuPath } from "@/lib/pdf-menu";

export async function publishMenu(expected: number, path: string | null, name: string) {
  const session = await requireAdminPage("/admin/pdf-menu");
  const current = await currentPublication();
  if (current.version !== expected) return "The menu changed. Refresh before publishing again.";
  if (path !== null && (!validMenuPath(path) || !(await getStoredPdf(path)))) {
    return "The uploaded PDF could not be verified. The published menu has not changed.";
  }
  const db = await createClient();
  // A unique version number also prevents simultaneous edits from silently overwriting one another.
  const { error } = await db.from("pdf_menu_versions").insert({
    version_number: expected + 1,
    label: path ? pdfName(name) : "Auto PDF",
    storage_path: path,
    config_snapshot: { source: path ? "custom" : "auto" },
    published_by: session.userId,
  });
  if (error) return "Could not publish the menu. Refresh and try again.";
  revalidatePath("/admin/pdf-menu");
  return null;
}
