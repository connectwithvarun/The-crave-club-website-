import { getEventCounts, metrics, type EventCounts } from "@/lib/analytics";
import { requireAdminPage } from "@/lib/auth";
import AdminAnalyticsPage from "./AdminAnalyticsPage";

export default async function Page() {
  await requireAdminPage("/admin/analytics");
  const counts = await getEventCounts();
  const data = counts && (Object.keys(metrics) as (keyof EventCounts)[]).map(key => ({
    name: metrics[key], count: counts[key],
  }));
  return <AdminAnalyticsPage data={data} />;
}
