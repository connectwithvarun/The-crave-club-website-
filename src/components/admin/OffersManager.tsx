"use client";

import { useConfirmation } from "@/components/brand/Confirmation";

import { promotionLink } from "@/lib/promotion-link";
import { localInput, savedTimestamp, offerStatus } from "@/lib/offer-schedule";
import React, { useState } from "react";
import {
  Plus,
  Tag,
  Save,
  Trash2,
  Edit3,
  X,
  Calendar,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { slugify } from "@/lib/format";
import type { PromotionRecord } from "@/types/database";

export function OffersManager({
  initialTime,
  initialPromotions,
}: {
  initialTime: number;
  initialPromotions: PromotionRecord[];
}) {
  const { ask, confirmation } = useConfirmation();
  const [now, setNow] = useState(initialTime);
  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const [promos, setPromos] = useState<PromotionRecord[]>(initialPromotions);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PromotionRecord | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const configured = isSupabaseConfigured();

  const [form, setForm] = useState({
    title: "",
    description: "",
    promo_code: "",
    placement: "homepage" as PromotionRecord["placement"],
    cta_label: "",
    cta_url: "",
    starts_at: "",
    ends_at: "",
    is_active: true,
    status: "published" as PromotionRecord["status"],
  });

  const showNotice = (type: "ok" | "err", msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 5000);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: "",
      description: "",
      promo_code: "",
      placement: "homepage",
      cta_label: "",
      cta_url: "",
      starts_at: "",
      ends_at: "",
      is_active: true,
      status: "published",
    });
    setModalOpen(true);
  };

  const openEdit = (promo: PromotionRecord) => {
    setEditing(promo);
    setForm({
      title: promo.title,
      description: promo.description ?? "",
      promo_code: promo.promo_code ?? "",
      placement: promo.placement,
      cta_label: promo.cta_label ?? "",
      cta_url: promo.cta_url ?? "",
      starts_at: localInput(promo.starts_at),
      ends_at: localInput(promo.ends_at),
      is_active: promo.is_active,
      status: promo.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured) {
      showNotice(
        "err",
        "Supabase is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to save promotions permanently."
      );
      return;
    }

    if (form.cta_url.trim() && !promotionLink(form.cta_url)) {
      showNotice("err", "Use a website path like /menu, a section like /#order or a full https:// link.");
      return;
    }
    if (form.cta_label.trim() && !form.cta_url.trim()) {
      showNotice("err", "Add a button link or clear the button label.");
      return;
    }
    const supabase = createClient();
    const payload = {
      title: form.title.trim(),
      slug: editing ? editing.slug : `${slugify(form.title)}-${Date.now().toString().slice(-4)}`,
      description: form.description.trim() || null,
      promo_code: form.promo_code.trim().toUpperCase() || null,
      placement: form.placement,
      cta_label: form.cta_label.trim() || null,
      cta_url: form.cta_url.trim() || null,
      starts_at: savedTimestamp(form.starts_at, editing?.starts_at),
      ends_at: savedTimestamp(form.ends_at, editing?.ends_at),
      is_active: form.is_active,
      status: form.status,
    };

    if (payload.starts_at && payload.ends_at && Date.parse(payload.ends_at) <= Date.parse(payload.starts_at)) {
      showNotice("err", "The offer must end after it starts.");
      return;
    }

    if (editing) {
      const { data, error } = await supabase
        .from("promotions")
        .update(payload)
        .eq("id", editing.id)
        .select()
        .single();
      if (error) {
        showNotice("err", error.message);
        return;
      }
      setPromos((prev) => prev.map((p) => (p.id === editing.id ? (data as PromotionRecord) : p)));
      setModalOpen(false);
      showNotice("ok", `Updated offer "${payload.title}".`);
    } else {
      const { data, error } = await supabase
        .from("promotions")
        .insert(payload)
        .select()
        .single();
      if (error) {
        showNotice("err", error.message);
        return;
      }
      setPromos((prev) => [data as PromotionRecord, ...prev]);
      setModalOpen(false);
      showNotice("ok", `Created offer "${payload.title}".`);
    }
  };

  const handleToggleActive = async (promo: PromotionRecord) => {
    if (!configured) {
      showNotice("err", "Connect Supabase in .env.local to update promotion status.");
      return;
    }
    const supabase = createClient();
    const nextVal = !promo.is_active;
    const { error } = await supabase
      .from("promotions")
      .update({ is_active: nextVal })
      .eq("id", promo.id).select("id").single();
    if (error) {
      showNotice("err", error.message);
      return;
    }
    setPromos((prev) =>
      prev.map((p) => (p.id === promo.id ? { ...p, is_active: nextVal } : p))
    );
    showNotice("ok", `"${promo.title}" marked ${nextVal ? "active" : "paused"}.`);
  };

  const handleDelete = async (promo: PromotionRecord) => {
    if (!configured) {
      showNotice("err", "Connect Supabase in .env.local to delete promotions.");
      return;
    }
    if (!(await ask({
      icon: "delete", title: "Delete promotion?", action: "Delete promotion",
      message: <>Permanently delete <strong>“{promo.title}”</strong>? This cannot be undone.</>,
    }))) return;
    const supabase = createClient();
    const { error } = await supabase.from("promotions").delete().eq("id", promo.id).select("id").single();
    if (error) {
      showNotice("err", error.message);
      return;
    }
    setPromos((prev) => prev.filter((p) => p.id !== promo.id));
    showNotice("ok", `Deleted promotion "${promo.title}".`);
  };

  return (
    <div className="space-y-6">
      {confirmation}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">OFFERS & PROMOTIONS</h1>
          <p className="text-sm text-[#000000]/70">
            Choose a homepage banner, top announcement, menu offer or pop-up. External Swiggy/Zomato offers are managed separately.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="font-display inline-flex items-center gap-2 bg-[#D51519] text-[#FFF9E7] hover:bg-[#000000] px-5 py-2.5 rounded-xl text-sm tracking-wide cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" /> CREATE OFFER / PROMO
        </button>
      </div>

      {!modalOpen && notice && (
        <div
          className={`p-3.5 rounded-xl border-2 text-xs font-bold ${
            notice.type === "ok"
              ? "bg-green-50 border-green-700 text-green-900"
              : "bg-[#D51519] border-[#000000] text-[#FFF9E7]"
          }`}
        >
          {notice.msg}
        </div>
      )}

      {promos.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-[#000000]/40 p-12 text-center space-y-3">
          <Tag className="w-10 h-10 text-[#D51519] mx-auto" />
          <p className="font-display text-3xl">NO ACTIVE PROMOTIONS</p>
          <p className="text-xs text-[#000000]/65 max-w-md mx-auto">
            Create promotional banners, launch-day specials, or combo discounts. Once Supabase is connected, published offers appear automatically and hide after expiry.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={openCreate}
              className="font-display inline-flex items-center gap-2 bg-[#000000] text-[#FFF9E7] hover:bg-[#D51519] px-5 py-2.5 rounded-xl text-sm tracking-wide cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" /> CREATE YOUR FIRST OFFER
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {promos.map((promo) => (
            <div
              key={promo.id}
              className="bg-white rounded-2xl border-2 border-[#000000] p-5 flex flex-col justify-between gap-4 poster-shadow-black"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase bg-[#000000] text-[#FFF9E7] px-2.5 py-0.5 rounded-full">
                      {promo.placement}
                    </span>
                    {promo.promo_code && (
                      <span className="text-[10px] font-extrabold uppercase bg-[#D51519] text-[#FFF9E7] px-2.5 py-0.5 rounded-full">
                        CODE: {promo.promo_code}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(promo)}
                    className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full cursor-pointer ${
                      promo.is_active ? "bg-green-700 text-white" : "bg-[#000000]/15 text-[#000000]"
                    }`}
                  >
                    {promo.is_active ? (
                      <><CheckCircle2 className="w-3 h-3" /> Enabled</>
                    ) : (
                      <><XCircle className="w-3 h-3" /> Paused</>
                    )}
                  </button>
                </div>

                <h2 className="font-display text-2xl text-[#D51519] leading-tight">
                  {promo.title}
                </h2>
                {promo.description && (
                  <p className="text-sm text-[#000000]/75 leading-relaxed">{promo.description}</p>
                )}

                {(promo.starts_at || promo.ends_at) && (
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#000000]/60 pt-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {promo.starts_at ? new Date(promo.starts_at).toLocaleDateString() : "Now"} →{" "}
                      {promo.ends_at ? new Date(promo.ends_at).toLocaleDateString() : "No expiry"}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#000000]/10">
                <span className="text-[10px] font-extrabold uppercase text-[#000000]/50">
                  {offerStatus(promo, now)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(promo)}
                    className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer"
                    aria-label={`Edit ${promo.title}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(promo)}
                    className="p-1.5 rounded-lg hover:bg-red-100 text-[#D51519] cursor-pointer"
                    aria-label={`Delete ${promo.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[80] bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSave}
            className="bg-[#FFF9E7] rounded-2xl border-[3px] border-[#000000] w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b-2 border-[#000000]/15 pb-3">
              <h2 className="font-display text-2xl">
                {editing ? "EDIT OFFER / PROMO" : "CREATE OFFER / PROMO"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {notice?.type === "err" && <p role="alert" className="text-sm font-bold text-crave-red">{notice.msg}</p>}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Offer Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Grand Opening Flat 20% Off"
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Valid on dine-in & takeaway orders..."
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Promo Code</label>
                  <input
                    value={form.promo_code}
                    onChange={(e) => setForm((f) => ({ ...f, promo_code: e.target.value }))}
                    placeholder="CRAVE20"
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Placement</label>
                  <select
                    aria-label="Placement"
                    value={form.placement}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, placement: e.target.value as PromotionRecord["placement"] }))
                    }
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                  >
                    <option value="homepage">Homepage Banner</option>
                    <option value="announcement">Top Announcement</option>
                    <option value="menu">Menu Page</option>
                    <option value="popup">Popup</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Start Date</label>
                  <input
                    type="datetime-local"
                    value={form.starts_at}
                    onChange={(e) => setForm((f) => ({ ...f, starts_at: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Expiry Date</label>
                  <input
                    type="datetime-local"
                    value={form.ends_at}
                    onChange={(e) => setForm((f) => ({ ...f, ends_at: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Button Label</label>
                  <input
                    value={form.cta_label}
                    onChange={(e) => setForm((f) => ({ ...f, cta_label: e.target.value }))}
                    placeholder="EXPLORE MENU"
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Button Link</label>
                  <input
                    value={form.cta_url}
                    onChange={(e) => setForm((f) => ({ ...f, cta_url: e.target.value }))}
                    placeholder="/menu"
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                  />
                  Active
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as PromotionRecord["status"] }))}
                  className="px-2.5 py-1 rounded-lg border-2 border-[#000000] bg-white text-xs font-bold"
                >
                  <option value="published">Publish Live</option>
                  <option value="draft">Save as Draft</option>
                  {editing?.status === "archived" && <option value="archived">Archived</option>}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t-2 border-[#000000]/15">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border-2 border-[#000000] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="font-display inline-flex items-center gap-1.5 bg-[#D51519] text-[#FFF9E7] px-5 py-2 rounded-lg text-sm cursor-pointer"
              >
                <Save className="w-4 h-4" /> SAVE OFFER
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
