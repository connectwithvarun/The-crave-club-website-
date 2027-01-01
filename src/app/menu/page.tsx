import { publicMetadata } from "@/lib/seo";
import React from "react";
import { getPublicSiteData } from "@/lib/data";
import { MenuExperience } from "@/components/public/MenuExperience";

export const metadata = publicMetadata("/menu");
export const dynamic = "force-dynamic";

export default async function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const data = await getPublicSiteData();
  return (
    <MenuExperience
      data={data}
      initialCategory={params.category}
      initialQuery={params.q}
    />
  );
}
