import { requireAdminPage } from "@/lib/auth";
import React from "react";
import { getAdminList } from "@/lib/admin-data";
import { formatINR } from "@/lib/format";
import { DietaryDot } from "@/components/brand/FoodDoodles";

export const dynamic = "force-dynamic";

export default async function AdminCombosPage() {
  await requireAdminPage("/admin/menu/combos");
  const combos = await getAdminList("combos");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">THE CRAVE BOX — COMBOS</h1>
        <p className="text-sm text-[#000000]/70">
          {combos.length} combo meals. Manage pricing and contents in Supabase.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {combos.map((combo) => (
          <div key={combo.id} className="bg-white rounded-2xl border-2 border-[#000000] p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-extrabold uppercase bg-[#D51519] text-[#FFF9E7] px-2.5 py-0.5 rounded-full">
                  {combo.badge_text || "COMBO"}
                </span>
                <DietaryDot dietary={combo.dietary} />
              </div>
              <h2 className="font-display text-2xl">{combo.name}</h2>
              <p className="text-xs text-[#000000]/75 mt-1.5 leading-relaxed">{combo.description}</p>
            </div>
            <div className="mt-4 pt-3 border-t flex items-center justify-between">
              <span className="font-display text-3xl text-[#D51519]">{formatINR(combo.price_paise)}</span>
              <span className="text-[10px] font-extrabold uppercase text-green-700">
                {combo.deleted_at ? "Archived" : combo.status !== "published" ? combo.status : combo.is_available ? "AVAILABLE" : "SOLD OUT"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
