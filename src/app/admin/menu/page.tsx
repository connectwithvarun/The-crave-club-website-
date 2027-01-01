import { requireAdminPage } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminMenuRedirect() {
  await requireAdminPage("/admin/menu");
  redirect("/admin/menu/items");
}
