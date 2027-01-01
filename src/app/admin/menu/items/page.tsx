import { getAdminMenu } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/auth";
import { canManageMenu } from "@/lib/admin-access";
import React from "react";
import { getPublicSiteData } from "@/lib/data";
import { MenuItemsManager } from "@/components/admin/MenuItemsManager";

export const dynamic = "force-dynamic";

export default async function AdminMenuItemsPage() {
  const session = await requireAdminPage("/admin/menu/items");
  const canEdit = canManageMenu(session.roles);
  const data = canEdit ? await getAdminMenu() : await getPublicSiteData();
  return <MenuItemsManager canEdit={canEdit} initialItems={data.menuItems} categories={data.categories} />;
}
