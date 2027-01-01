import { publicMetadata } from "@/lib/seo";
import React from "react";
import { getPublicSiteData } from "@/lib/data";
import { HomeExperience } from "@/components/public/HomeExperience";

export const metadata = publicMetadata("/");
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getPublicSiteData();
  return <HomeExperience data={data} />;
}
