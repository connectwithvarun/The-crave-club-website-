import { requireAdminPage } from "@/lib/auth";
import { getAdminMenu, getHomepageSections } from "@/lib/admin-data";
import { createClient } from "@/lib/supabase/server";
import { homePhoto, placements, type Photo, type Target } from "@/lib/media";
import MediaLibrary from "./MediaLibrary";

async function getPhotos() {
  const db = await createClient();
  const photos: (Photo & { mime_type: string })[] = [];
  for (;;) {
    const { data, error } = await db.from("media_assets")
      .select("id,filename,public_url,alt_text,collection,updated_at,mime_type")
      .order("created_at", { ascending: false }).order("id")
      .range(photos.length, photos.length + 499);
    if (error || !data) throw new Error("Could not load media");
    photos.push(...data);
    if (data.length < 500) break;
  }
  return photos.filter(photo => photo.mime_type.startsWith("image/"));
}

export default async function AdminMediaPage() {
  await requireAdminPage("/admin/media");
  const [photos, menu, sections] = await Promise.all([getPhotos(), getAdminMenu(), getHomepageSections()]);
  const targets: Target[] = [];
  for (const table of ["menu_items", "categories"] as const) {
    const rows = table === "menu_items" ? menu.menuItems : menu.categories;
    for (const row of rows) {
      if (row.deleted_at || row.status === "archived") continue;
      targets.push({ table, id: row.id, label: row.name, url: row.image_url, updated_at: row.updated_at });
    }
  }
  for (const placement of placements) {
    const section = sections.find(s => s.section_key === placement.section);
    if (section) targets.push({
      table: "website_sections", id: section.id, label: placement.label, key: placement.key,
      url: homePhoto(section, placement).src, updated_at: section.updated_at,
    });
  }
  return <MediaLibrary initialPhotos={photos} initialTargets={targets} />;
}
