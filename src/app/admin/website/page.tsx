import { requireAdminPage } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminWebsiteRedirect() {
  await requireAdminPage("/admin/website");
  redirect("/admin/website/homepage");
}
