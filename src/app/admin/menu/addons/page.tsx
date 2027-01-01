import { requireAdminPage } from "@/lib/auth";
import React from "react";
import { getPublicSiteData } from "@/lib/data";
import { formatINR } from "@/lib/format";
import { DietaryDot } from "@/components/brand/FoodDoodles";

export const dynamic = "force-dynamic";

export default async function AdminAddonsPage() {
  await requireAdminPage("/admin/menu/addons");
  const data = await getPublicSiteData();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">VARIANTS & ADD-ONS</h1>
        <p className="text-sm text-[#000000]/70">
          Structured add-on groups for burger meal upgrades and pasta protein choices.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {data.addonGroups.map((group) => (
          <div key={group.id} className="bg-white rounded-2xl border-2 border-[#000000] p-5 space-y-3">
            <div>
              <h2 className="font-display text-2xl text-[#D51519]">{group.name}</h2>
              <p className="text-xs text-[#000000]/70">{group.description}</p>
            </div>
            <div className="space-y-2">
              {(group.addons ?? []).map((addon) => (
                <div key={addon.id} className="flex items-center justify-between p-3 rounded-xl bg-[#FFF9E7] border">
                  <div className="flex items-center gap-2">
                    <DietaryDot dietary={addon.dietary} />
                    <span className="font-bold text-sm">{addon.name}</span>
                  </div>
                  <span className="font-display text-lg text-[#D51519]">+{formatINR(addon.price_paise)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
