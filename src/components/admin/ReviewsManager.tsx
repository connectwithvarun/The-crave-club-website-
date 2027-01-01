"use client";

import { useConfirmation } from "@/components/brand/Confirmation";

import React, { useState } from "react";
import {
  Plus,
  MessageSquare,
  Save,
  Trash2,
  Edit3,
  X,
  Star,
  CheckCircle2,
  EyeOff,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { ReviewRecord } from "@/types/database";

export function ReviewsManager({
  initialReviews,
}: {
  initialReviews: ReviewRecord[];
}) {
  const { ask, confirmation } = useConfirmation();
  const [reviews, setReviews] = useState<ReviewRecord[]>(initialReviews);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ReviewRecord | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const configured = isSupabaseConfigured();

  const [form, setForm] = useState({
    customer_name: "",
    quote: "",
    rating: "5",
    source: "Google",
    card_theme: "red" as "red" | "black",
    is_approved: true,
    is_featured: false,
  });

  const showNotice = (type: "ok" | "err", msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 5000);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      customer_name: "",
      quote: "",
      rating: "5",
      source: "Google",
      card_theme: "red",
      is_approved: true,
      is_featured: false,
    });
    setModalOpen(true);
  };

  const openEdit = (rev: ReviewRecord) => {
    setEditing(rev);
    setForm({
      customer_name: rev.customer_name,
      quote: rev.quote,
      rating: rev.rating ? String(rev.rating) : "5",
      source: rev.source ?? "",
      card_theme: rev.card_theme,
      is_approved: rev.is_approved,
      is_featured: rev.is_featured,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured) {
      showNotice(
        "err",
        "Supabase is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to save customer reviews permanently."
      );
      return;
    }

    const supabase = createClient();
    const payload = {
      customer_name: form.customer_name.trim(),
      quote: form.quote.trim(),
      rating: Number(form.rating) || null,
      source: form.source.trim() || null,
      card_theme: form.card_theme,
      is_approved: form.is_approved,
      is_featured: form.is_featured,
    };

    if (editing) {
      const { data, error } = await supabase
        .from("reviews")
        .update(payload)
        .eq("id", editing.id)
        .select()
        .single();
      if (error) {
        showNotice("err", error.message);
        return;
      }
      setReviews((prev) => prev.map((r) => (r.id === editing.id ? (data as ReviewRecord) : r)));
      setModalOpen(false);
      showNotice("ok", `Updated review from "${payload.customer_name}".`);
    } else {
      const { data, error } = await supabase
        .from("reviews")
        .insert(payload)
        .select()
        .single();
      if (error) {
        showNotice("err", error.message);
        return;
      }
      setReviews((prev) => [data as ReviewRecord, ...prev]);
      setModalOpen(false);
      showNotice("ok", `Added review from "${payload.customer_name}".`);
    }
  };

  const handleToggleApprove = async (rev: ReviewRecord) => {
    if (!configured) {
      showNotice("err", "Connect Supabase in .env.local to approve or hide reviews.");
      return;
    }
    const supabase = createClient();
    const nextVal = !rev.is_approved;
    const { error } = await supabase
      .from("reviews")
      .update({ is_approved: nextVal })
      .eq("id", rev.id).select("id").single();
    if (error) {
      showNotice("err", error.message);
      return;
    }
    setReviews((prev) =>
      prev.map((r) => (r.id === rev.id ? { ...r, is_approved: nextVal } : r))
    );
    showNotice("ok", `Review from "${rev.customer_name}" ${nextVal ? "approved" : "hidden"}.`);
  };

  const handleDelete = async (rev: ReviewRecord) => {
    if (!configured) {
      showNotice("err", "Connect Supabase in .env.local to delete reviews.");
      return;
    }
    if (!(await ask({
      icon: "delete", title: "Delete review?", action: "Delete review",
      message: <>Permanently delete the review from <strong>{rev.customer_name}</strong>? This cannot be undone.</>,
    }))) return;
    const supabase = createClient();
    const { error } = await supabase.from("reviews").delete().eq("id", rev.id).select("id").single();
    if (error) {
      showNotice("err", error.message);
      return;
    }
    setReviews((prev) => prev.filter((r) => r.id !== rev.id));
    showNotice("ok", `Deleted review from "${rev.customer_name}".`);
  };

  return (
    <div className="space-y-6">
      {confirmation}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">CUSTOMER REVIEWS</h1>
          <p className="text-sm text-[#000000]/70">
            Add genuine customer reviews only. Until approved reviews exist, the homepage shows &ldquo;THE CLUB IS JUST GETTING STARTED.&rdquo;
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="font-display inline-flex items-center gap-2 bg-[#D51519] text-[#FFF9E7] hover:bg-[#000000] px-5 py-2.5 rounded-xl text-sm tracking-wide cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" /> ADD REVIEW
        </button>
      </div>

      {notice && (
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

      {reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-[#000000]/40 p-12 text-center space-y-3">
          <MessageSquare className="w-10 h-10 text-[#D51519] mx-auto" />
          <p className="font-display text-3xl">THE CLUB IS JUST GETTING STARTED.</p>
          <p className="text-xs text-[#000000]/65 max-w-md mx-auto">
            No fabricated testimonials are stored or shown. Add verified Google, Instagram or dine-in reviews here once your café launches.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={openCreate}
              className="font-display inline-flex items-center gap-2 bg-[#000000] text-[#FFF9E7] hover:bg-[#D51519] px-5 py-2.5 rounded-xl text-sm tracking-wide cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" /> ADD FIRST REVIEW
            </button>
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className={`rounded-2xl border-2 border-[#000000] p-5 flex flex-col justify-between gap-4 poster-shadow-black text-[#FFF9E7] ${
                rev.card_theme === "black" ? "bg-[#000000]" : "bg-[#D51519]"
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: rev.rating ?? 5 }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-[#FFF9E7] text-[#FFF9E7]" />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleApprove(rev)}
                    className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full cursor-pointer ${
                      rev.is_approved ? "bg-[#FFF9E7] text-[#000000]" : "bg-black/40 text-[#FFF9E7]"
                    }`}
                  >
                    {rev.is_approved ? (
                      <><CheckCircle2 className="w-3 h-3" /> Approved</>
                    ) : (
                      <><EyeOff className="w-3 h-3" /> Hidden</>
                    )}
                  </button>
                </div>
                <p className="text-sm font-medium leading-relaxed">&ldquo;{rev.quote}&rdquo;</p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/20">
                <div>
                  <p className="font-display text-lg leading-none">{rev.customer_name}</p>
                  {rev.source && (
                    <p className="text-[10px] uppercase tracking-widest opacity-80 mt-0.5">{rev.source}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(rev)}
                    className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                    aria-label={`Edit review from ${rev.customer_name}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(rev)}
                    className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                    aria-label={`Delete review from ${rev.customer_name}`}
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
                {editing ? "EDIT CUSTOMER REVIEW" : "ADD CUSTOMER REVIEW"}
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

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Customer Name *</label>
                <input
                  required
                  value={form.customer_name}
                  onChange={(e) => setForm((f) => ({ ...f, customer_name: e.target.value }))}
                  placeholder="e.g. Rohan S."
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Review Quote *</label>
                <textarea
                  required
                  rows={3}
                  value={form.quote}
                  onChange={(e) => setForm((f) => ({ ...f, quote: e.target.value }))}
                  placeholder="Paste genuine feedback from the customer..."
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Rating</label>
                  <select
                    value={form.rating}
                    onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                  >
                    <option value="5">5 Stars</option>
                    <option value="4">4 Stars</option>
                    <option value="3">3 Stars</option>
                    <option value="2">2 Stars</option>
                    <option value="1">1 Star</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Source</label>
                  <input
                    value={form.source}
                    onChange={(e) => setForm((f) => ({ ...f, source: e.target.value }))}
                    placeholder="Google / Instagram"
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Card Theme</label>
                  <select
                    value={form.card_theme}
                    onChange={(e) => setForm((f) => ({ ...f, card_theme: e.target.value as "red" | "black" }))}
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                  >
                    <option value="red">Bright Red</option>
                    <option value="black">Deep Black</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_approved}
                    onChange={(e) => setForm((f) => ({ ...f, is_approved: e.target.checked }))}
                  />
                  Approved (Visible on site)
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => setForm((f) => ({ ...f, is_featured: e.target.checked }))}
                  />
                  Featured
                </label>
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
                <Save className="w-4 h-4" /> SAVE REVIEW
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
