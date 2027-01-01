import { requireAdminPage } from "@/lib/auth";
import React from "react";
import { getAdminList } from "@/lib/admin-data";
import { OffersManager } from "@/components/admin/OffersManager";

export const dynamic = "force-dynamic";

export default async function AdminOffersPage() {
  await requireAdminPage("/admin/offers");
  const promotions = await getAdminList("promotions");
  return <OffersManager initialTime={Date.now()} initialPromotions={promotions} />;
}
