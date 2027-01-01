import { getHomepageSections } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/auth";
import React from "react";
import { getPublicSiteData } from "@/lib/data";
import { SettingsManager } from "@/components/admin/SettingsManager";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdminPage("/admin/settings");
  const [data, sections] = await Promise.all([getPublicSiteData(), getHomepageSections()]);
  const locSection = sections.find((s) => s.section_key === "location");
  if (!locSection) throw new Error("Location section unavailable");
  const initialLocationHeading =
    ((locSection?.published_content as Record<string, string> | undefined)?.heading) ??
    `COMING SOON TO ${data.store.city.toUpperCase()}.`;

  return (
    <SettingsManager
      locationSection={locSection}
      initialBrand={data.brand}
      initialStore={data.store}
      initialLocationHeading={initialLocationHeading}
    />
  );
}
