import { requireAdminPage } from "@/lib/auth";
import React from "react";
import { Download } from "lucide-react";

export default async function AdminBackupPage() {
  await requireAdminPage("/admin/backup");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">BACKUP & EXPORT</h1>
        <p className="text-sm text-[#000000]/70">
          Export your menu, pricing, website configuration and PDF menu. Passwords and secrets are never exported.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <a
          href="/api/admin/backup?format=csv"
          className="bg-white rounded-2xl border-2 border-[#000000] p-5 hover:bg-[#FFF9E7] transition-colors flex flex-col justify-between gap-4 poster-shadow-black"
        >
          <div>
            <p className="font-display text-2xl">MENU CSV</p>
            <p className="text-xs text-[#000000]/70 mt-1">All products, INR pricing and dietary tags.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#D51519]">
            <Download className="w-4 h-4" /> Download CSV
          </span>
        </a>

        <a
          href="/api/admin/backup?format=json"
          className="bg-white rounded-2xl border-2 border-[#000000] p-5 hover:bg-[#FFF9E7] transition-colors flex flex-col justify-between gap-4 poster-shadow-black"
        >
          <div>
            <p className="font-display text-2xl">FULL JSON</p>
            <p className="text-xs text-[#000000]/70 mt-1">CMS records and media links. Uploaded files are stored separately.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#D51519]">
            <Download className="w-4 h-4" /> Download JSON
          </span>
        </a>

        <a
          href="/api/menu-pdf"
          className="bg-[#D51519] text-[#FFF9E7] rounded-2xl border-2 border-[#000000] p-5 hover:bg-[#000000] transition-colors flex flex-col justify-between gap-4 poster-shadow-black"
        >
          <div>
            <p className="font-display text-2xl">PDF MENU</p>
            <p className="text-xs text-[#FFF9E7]/85 mt-1">Live 6-page A4 print-ready menu PDF.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase">
            <Download className="w-4 h-4" /> Download PDF
          </span>
        </a>
      </div>
    </div>
  );
}
