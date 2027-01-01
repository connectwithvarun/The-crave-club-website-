"use client";

import { useRouter } from "next/navigation";
import { moveSection, publishLayout } from "@/lib/home-layout";
import React, { useState } from "react";
import { ArrowUp, ArrowDown, Eye, EyeOff, Save } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { WebsiteSectionRecord } from "@/types/database";

export default function AdminHomepageEditorPage({ initialSections }: { initialSections: WebsiteSectionRecord[] }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSections);
  const [sections, setSections] = useState<WebsiteSectionRecord[]>(initialSections);
  const [publishing, setPublishing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const move = (idx: number, dir: -1 | 1) => {
    setNotice(null);
    setSections(prev => moveSection(prev, idx, dir));
  };

  const toggleVisible = (id: string) => {
    setNotice(null);
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, is_visible: !s.is_visible } : s))
    );
  };

  const handlePublish = async () => {
    if (!configured) {
      setNotice("Connect Supabase in .env.local to publish section order and visibility changes live.");
      return;
    }
    setPublishing(true);
    setNotice(null);
    try {
      const changed = await publishLayout(createClient(), saved, sections);
      setSaved(sections);
      setNotice(changed ? "Homepage layout published." : "No layout changes to publish.");
      if (changed) router.refresh();
    } catch {
      setNotice("Could not confirm the full layout. Some changes may have saved. Reload to check before retrying.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">NO-CODE HOMEPAGE EDITOR</h1>
          <p className="text-sm text-[#000000]/70">
            Reorder homepage sections and control visibility without touching source code.
          </p>
        </div>
        <button
          type="button"
          disabled={publishing || !sections.length}
          onClick={handlePublish}
          className="font-display inline-flex items-center gap-2 bg-[#D51519] text-[#FFF9E7] px-5 py-2.5 rounded-xl text-sm hover:bg-[#000000] transition-colors cursor-pointer"
        >
          <Save className="w-4 h-4" /> PUBLISH LAYOUT
        </button>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-[#000000] text-[#FFF9E7] text-xs font-bold">
          {notice}
        </div>
      )}

      <div className="space-y-3">
        {sections.map((sec, idx) => (
          <div
            key={sec.id}
            className={`bg-white rounded-2xl border-2 border-[#000000] p-4 flex items-center justify-between gap-4 ${
              !sec.is_visible ? "opacity-55" : ""
            }`}
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="font-display text-2xl text-[#D51519] w-8 text-center">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <h2 className="font-bold text-sm truncate">{sec.label}</h2>
                <p className="text-[11px] uppercase tracking-wider text-[#000000]/50">
                  key: {sec.section_key} • type: {sec.section_type}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => move(idx, -1)}
                disabled={publishing || idx === 0}
                className="p-2 rounded-lg border border-[#000000]/20 hover:bg-[#FFF9E7] disabled:opacity-30 cursor-pointer"
                aria-label={"Move " + sec.label + " up"}
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => move(idx, 1)}
                disabled={publishing || idx === sections.length - 1}
                className="p-2 rounded-lg border border-[#000000]/20 hover:bg-[#FFF9E7] disabled:opacity-30 cursor-pointer"
                aria-label={"Move " + sec.label + " down"}
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={() => toggleVisible(sec.id)}
                className={`p-2 rounded-lg border border-[#000000]/20 cursor-pointer ${
                  sec.is_visible ? "bg-green-700 text-white" : "bg-[#000000] text-[#FFF9E7]"
                }`}
                aria-pressed={sec.is_visible}
                aria-label={(sec.is_visible ? "Hide " : "Show ") + sec.label}
              >
                {sec.is_visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
