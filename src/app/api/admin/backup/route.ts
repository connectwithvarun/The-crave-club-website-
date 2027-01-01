import { getAdminSession } from "@/lib/auth";
import { canAccessAdminPage } from "@/lib/admin-access";
import { createClient } from "@/lib/supabase/server";
import { buildExport } from "@/lib/backup";

export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(request: Request) {
  try {
    const session = await getAdminSession();
    if (!session || !canAccessAdminPage(session.roles, "/admin/backup")) {
      return new Response("Owner sign-in required.", { status: session ? 403 : 401, headers });
    }
    const format = new URL(request.url).searchParams.get("format");
    if (format !== "csv" && format !== "json") {
      return new Response("Select CSV or JSON.", { status: 400, headers });
    }
    const body = await buildExport(await createClient(), format);
    const csv = format === "csv";
    const filename = csv ? "the-crave-club-menu.csv" : "the-crave-club-cms-backup.json";
    return new Response(body, {
      headers: {
        ...headers,
        "Content-Type": (csv ? "text/csv" : "application/json") + "; charset=utf-8",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
      },
    });
  } catch {
    return new Response("Export incomplete. Please return to Backup & Export and try again.", {
      status: 503, headers,
    });
  }
}
