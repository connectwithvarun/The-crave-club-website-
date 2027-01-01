import { getOrderingPlatforms } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/auth";
import AdminOrderingPage from "./AdminOrderingPage";

export default async function Page() {
  await requireAdminPage("/admin/ordering");
  return <AdminOrderingPage initialPlatforms={await getOrderingPlatforms()} />;
}
