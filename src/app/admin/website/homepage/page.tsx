import { getHomepageSections } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/auth";
import AdminHomepageEditorPage from "./AdminHomepageEditorPage";

export default async function Page() {
  await requireAdminPage("/admin/website/homepage");
  return <AdminHomepageEditorPage initialSections={await getHomepageSections()} />;
}
