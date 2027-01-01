import { requireAdminPage } from "@/lib/auth";
import React from "react";
import { getAdminList } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdminPage("/admin/menu/categories");
  const categories = await getAdminList("categories");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">MENU CATEGORIES</h1>
        <p className="text-sm text-[#000000]/70">
          {categories.length} menu categories. Club Exclusives references your signature dishes without duplicating prices.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <div key={cat.id} className="bg-white rounded-2xl border-2 border-[#000000] p-4 flex items-center gap-4">
            <img
              src={cat.image_url || "/images/crave-monster-burger.jpg"}
              alt={cat.name}
              className="w-16 h-16 rounded-xl object-contain bg-[#FFF9E7] border p-1 food-cutout shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl truncate">{cat.name}</h2>
                <span className="text-[10px] font-extrabold uppercase bg-[#000000] text-[#FFF9E7] px-2 py-0.5 rounded-full">
                  {cat.deleted_at ? "Archived" : cat.status !== "published" ? cat.status : !cat.is_enabled ? "Disabled" : "#" + cat.display_order}
                </span>
              </div>
              <p className="text-xs font-bold text-[#D51519] mt-0.5">{cat.tagline}</p>
              <p className="text-xs text-[#000000]/65 line-clamp-2 mt-1">{cat.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
