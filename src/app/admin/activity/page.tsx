import { requireAdminPage } from "@/lib/auth";
import { getActivity } from "@/lib/activity";
import { ActivityRows } from "@/components/admin/ActivityRows";
import Link from "next/link";
import { History } from "lucide-react";

export default async function AdminActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdminPage("/admin/activity");
  const requested = Number((await searchParams).page);
  const page = Number.isSafeInteger(requested) && requested > 0 && requested < 10000000 ? requested : 1;
  const activity = await getActivity(page, 25);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">ACTIVITY & AUDIT LOG</h1>
        <p className="text-sm text-[#000000]/70">
          Team changes to the menu, website, settings and permissions. Newest entries appear first.
        </p>
      </div>
      {activity?.rows.length ? (
        <div className="bg-white rounded-2xl border-2 border-[#000000] p-5">
          <ActivityRows rows={activity.rows} expanded />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border-2 border-dashed border-[#000000]/40 p-12 text-center space-y-2">
          <History className="w-8 h-8 text-[#D51519] mx-auto" />
          <p className="font-display text-2xl">{!activity ? "ACTIVITY UNAVAILABLE" : page > 1 ? "NO OLDER ENTRIES" : "NO ACTIVITY RECORDED"}</p>
          <p className="text-xs text-[#000000]/65">
            {!activity ? "Refresh to retry loading the activity log." : "Only recorded changes appear here."}
          </p>
        </div>
      )}
      {(page > 1 || activity?.more) && (
        <nav aria-label="Activity pages" className="flex gap-4 text-xs font-bold text-[#D51519]">
          {page > 1 && <Link href={`/admin/activity?page=${page - 1}`}>← Newer</Link>}
          {activity?.more && <Link href={`/admin/activity?page=${page + 1}`}>Older →</Link>}
        </nav>
      )}
    </div>
  );
}
