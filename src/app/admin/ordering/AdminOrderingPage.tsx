"use client";

import React, { useState } from "react";
import { Save, ExternalLink } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { OrderingPlatformRecord } from "@/types/database";

export default function AdminOrderingPage({ initialPlatforms }: { initialPlatforms: OrderingPlatformRecord[] }) {
  const [platforms, setPlatforms] = useState<OrderingPlatformRecord[]>(initialPlatforms);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const updateField = (id: string, patch: Partial<OrderingPlatformRecord>) => {
    setPlatforms((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleSave = async (platform: OrderingPlatformRecord) => {
    if (!configured) {
      setNotice("Connect Supabase in .env.local to save real Swiggy, Zomato & WhatsApp links.");
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const { data, error } = await createClient()
        .from("ordering_platforms")
        .update({
          url: platform.url || null,
          whatsapp_number: platform.whatsapp_number || null,
          is_enabled: platform.is_enabled,
        })
        .eq("id", platform.id)
        .select("*")
        .single();
      if (error || !data) throw new Error("Save failed");
      updateField(platform.id, data);
      setNotice(platform.display_name + " settings saved!");
    } catch {
      setNotice("Could not confirm the save. Reload to check the current ordering settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">ONLINE ORDERING PLATFORMS</h1>
        <p className="text-sm text-[#000000]/70">
          Leave disabled to display &ldquo;Coming Soon&rdquo;. Never fabricate listing URLs.
        </p>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-[#000000] text-[#FFF9E7] text-xs font-bold">
          {notice}
        </div>
      )}

      <div className="grid gap-4">
        {platforms.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border-2 border-[#000000] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">{p.display_name}</h2>
              <label className="inline-flex items-center gap-2 text-xs font-extrabold uppercase cursor-pointer">
                <input disabled={saving}
                  type="checkbox"
                  checked={p.is_enabled}
                  onChange={(e) => updateField(p.id, { is_enabled: e.target.checked })}
                />
                {p.is_enabled ? "Enabled (Live)" : "Disabled (Coming Soon)"}
              </label>
            </div>

            {p.platform_key === "whatsapp" ? (
              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">
                  WhatsApp Business Number (with country code, e.g. 9198XXXXXXXX)
                </label>
                <input disabled={saving}
                  type="tel"
                  value={p.whatsapp_number ?? ""}
                  onChange={(e) => updateField(p.id, { whatsapp_number: e.target.value })}
                  placeholder="91XXXXXXXXXX"
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] text-sm"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">
                  {p.display_name} Restaurant Listing URL
                </label>
                <input disabled={saving}
                  type="url"
                  value={p.url ?? ""}
                  onChange={(e) => updateField(p.id, { url: e.target.value })}
                  placeholder={`https://www.${p.platform_key}.com/...`}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] text-sm"
                />
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(p)}
                className="font-display inline-flex items-center gap-1.5 bg-[#D51519] text-[#FFF9E7] px-4 py-2 rounded-lg text-sm cursor-pointer"
              >
                <Save className="w-4 h-4" /> SAVE {p.display_name.toUpperCase()}
              </button>
              {p.url && (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold underline"
                >
                  Test Link <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
