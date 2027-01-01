"use client";

import { useConfirmation } from "@/components/brand/Confirmation";

import React, { useMemo, useState } from "react";
import {
  Search,
  Plus,
  LayoutGrid,
  List,
  Edit3,
  Trash2,
  CheckCircle2,
  XCircle,
  Sparkles,
  Save,
  X,
} from "lucide-react";
import { DietaryDot } from "@/components/brand/FoodDoodles";
import { formatINR, slugify } from "@/lib/format";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { CategoryRecord, DietaryType, MenuItemRecord } from "@/types/database";

function isArchived(record: MenuItemRecord | CategoryRecord) {
  return Boolean(record.deleted_at) || record.status === "archived";
}

export function MenuItemsManager({
  canEdit,
  initialItems,
  categories,
}: {
  canEdit: boolean;
  initialItems: MenuItemRecord[];
  categories: CategoryRecord[];
}) {
  const editableCategories = categories.filter(category => !isArchived(category));
  const { ask, confirmation } = useConfirmation();
  const [items, setItems] = useState<MenuItemRecord[]>(initialItems);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [view, setView] = useState<"table" | "cards">("table");
  const [notice, setNotice] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [editing, setEditing] = useState<MenuItemRecord | null>(null);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category_id: editableCategories[0]?.id ?? "",
    short_description: "",
    price_rupees: "",
    dietary: "veg" as DietaryType,
    portion_size: "",
    is_signature: false,
    is_available: true,
    status: "published" as "draft" | "published",
  });

  const configured = isSupabaseConfigured();
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (isArchived(item) !== (catFilter === "archived")) return false;
      if (catFilter === "draft" || catFilter === "published") {
        if (item.status !== catFilter) return false;
      } else if (catFilter !== "all" && catFilter !== "archived" && item.category_id !== catFilter) {
        return false;
      }
      if (q && !`${item.name} ${item.short_description ?? ""}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, search, catFilter]);

  const showNotice = (type: "ok" | "err", msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 4500);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      category_id: editableCategories[0]?.id ?? "",
      short_description: "",
      price_rupees: "199",
      dietary: "veg",
      portion_size: "1 Regular",
      is_signature: false,
      is_available: true,
      status: "draft",
    });
    setCreating(true);
  };

  const openEdit = (item: MenuItemRecord) => {
    setCreating(false);
    setEditing(item);
    setForm({
      name: item.name,
      category_id: item.category_id,
      short_description: item.short_description ?? "",
      price_rupees: String(item.price_paise / 100),
      dietary: item.dietary,
      portion_size: item.portion_size ?? "",
      is_signature: item.is_signature,
      is_available: item.is_available,
      status: item.status === "draft" ? "draft" : "published",
    });
  };

  const requireSupabase = (): boolean => {
    if (!configured) {
      showNotice(
        "err",
        "Supabase is not connected yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to save real database changes."
      );
      return false;
    }
    return true;
  };

  const handleToggleAvailability = async (item: MenuItemRecord) => {
    if (!requireSupabase()) return;
    const supabase = createClient();
    const nextVal = !item.is_available;
    const { error } = await supabase
      .from("menu_items")
      .update({ is_available: nextVal })
      .eq("id", item.id)
      .select("id")
      .single();
    if (error) {
      showNotice("err", error.message);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_available: nextVal } : i))
    );
    showNotice("ok", `${item.name} marked ${nextVal ? "available" : "sold out"}.`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireSupabase()) return;

    const pricePaise = Math.round(Number(form.price_rupees) * 100);
    if (!Number.isFinite(pricePaise) || pricePaise < 0) {
      showNotice("err", "Please enter a valid price in INR.");
      return;
    }

    const supabase = createClient();
    const payload = {
      name: form.name.trim(),
      slug: editing ? editing.slug : `${slugify(form.name)}-${Date.now().toString().slice(-4)}`,
      category_id: form.category_id,
      short_description: form.short_description.trim() || null,
      price_paise: pricePaise,
      dietary: form.dietary,
      portion_size: form.portion_size.trim() || null,
      is_signature: form.is_signature,
      is_available: form.is_available,
      status: form.status,
      published_at: form.status === "published" ? new Date().toISOString() : null,
    };

    if (editing) {
      const { data, error } = await supabase
        .from("menu_items")
        .update(payload)
        .eq("id", editing.id)
        .select()
        .single();
      if (error) {
        showNotice("err", error.message);
        return;
      }
      setItems((prev) => prev.map((i) => (i.id === editing.id ? { ...i, ...data } : i)));
      setEditing(null);
      showNotice("ok", `Updated "${payload.name}" in Supabase.`);
    } else {
      const { data, error } = await supabase
        .from("menu_items")
        .insert(payload)
        .select()
        .single();
      if (error) {
        showNotice("err", error.message);
        return;
      }
      setItems((prev) => [data as MenuItemRecord, ...prev]);
      setCatFilter("all");
      setSearch("");
      setCreating(false);
      showNotice("ok", `Created "${payload.name}" as ${payload.status}.`);
    }
  };

  const handleArchive = async (item: MenuItemRecord) => {
    if (!requireSupabase()) return;
    const restoring = isArchived(item);
    if (!(await ask({
      icon: restoring ? "restore" : "archive",
      title: restoring ? "Restore as draft?" : "Archive menu item?",
      action: restoring ? "Restore draft" : "Archive item",
      message: <><strong>{item.name}</strong>{restoring
        ? " will return as a draft. Publish it to show it on the menu."
        : " will be hidden from the public menu. You can restore it later."}</>,
    }))) return;
    const { data, error } = await createClient()
      .from("menu_items")
      .update(restoring
        ? { deleted_at: null, status: "draft", published_at: null }
        : { deleted_at: new Date().toISOString(), status: "archived" })
      .eq("id", item.id)
      .select()
      .single();
    if (error) {
      showNotice("err", error.message);
      return;
    }
    setItems(prev => prev.map(row => row.id === item.id ? data : row));
    showNotice("ok", restoring ? "Restored to Drafts." : "Moved to Archived.");
  };

  const restoreButton = (item: MenuItemRecord) => (
    <button type="button" className="text-xs font-bold text-[#D51519] cursor-pointer"
      onClick={() => handleArchive(item)}>Restore draft</button>
  );

  return (
    <div className="space-y-6">
      {confirmation}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-[#000000]">MENU ITEMS</h1>
          <p className="text-sm text-[#000000]/70">
            {canEdit ? "Manage products, INR prices, dietary tags, availability and draft/publish status." : "Update menu item availability."}
          </p>
        </div>
        {canEdit && <button
          type="button"
          onClick={openCreate}
          className="font-display inline-flex items-center gap-2 bg-[#D51519] text-[#FFF9E7] hover:bg-[#000000] px-5 py-2.5 rounded-xl text-sm tracking-wide cursor-pointer"
        >
          <Plus className="w-4 h-4" /> ADD NEW ITEM
        </button>}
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

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-4 rounded-2xl border-2 border-[#000000]">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#000000]/45 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border-2 border-[#000000] text-sm"
            />
          </div>
          <select
            aria-label="Filter by category or status"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border-2 border-[#000000] text-sm font-semibold bg-white"
          >
            <option value="all">All Categories</option>
            {canEdit && <optgroup label="Status">
              <option value="draft">Drafts</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </optgroup>}
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}{isArchived(c) ? " (Archived)" : !c.is_enabled || c.status !== "published" ? " (Hidden)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setView("table")}
            className={`p-2 rounded-lg border-2 border-[#000000] cursor-pointer ${
              view === "table" ? "bg-[#000000] text-[#FFF9E7]" : "bg-white"
            }`}
            aria-label="Table view"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setView("cards")}
            className={`p-2 rounded-lg border-2 border-[#000000] cursor-pointer ${
              view === "cards" ? "bg-[#000000] text-[#FFF9E7]" : "bg-white"
            }`}
            aria-label="Card view"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Table View */}
      {view === "table" ? (
        <div className="bg-white rounded-2xl border-2 border-[#000000] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#000000] text-[#FFF9E7] text-xs uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Availability</th>
                {canEdit && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#000000]/10">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#FFF9E7]/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <DietaryDot dietary={item.dietary} />
                      <div>
                        <p className="font-bold flex items-center gap-1.5">
                          {item.name}
                          {item.is_signature && <Sparkles className="w-3.5 h-3.5 text-[#D51519]" />}
                        </p>
                        <p className="text-xs text-[#000000]/55 line-clamp-1">{item.short_description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    {catMap.get(item.category_id)?.name ?? "—"}
                  </td>
                  <td className="px-4 py-3 font-display text-lg text-[#D51519]">
                    {formatINR(item.price_paise)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                        !isArchived(item) && item.status === "published"
                          ? "bg-green-100 text-green-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {isArchived(item) ? "archived" : item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={isArchived(item)} onClick={() => handleToggleAvailability(item)}
                      className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full cursor-pointer ${
                        item.is_available
                          ? "bg-green-700 text-white"
                          : "bg-[#000000] text-[#FFF9E7]"
                      }`}
                    >
                      {item.is_available ? (
                        <><CheckCircle2 className="w-3.5 h-3.5" /> Available</>
                      ) : (
                        <><XCircle className="w-3.5 h-3.5" /> Sold Out</>
                      )}
                    </button>
                  </td>
                  {canEdit && <td className="px-4 py-3 text-right whitespace-nowrap">
                  {isArchived(item) ? restoreButton(item) : <>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="p-1.5 rounded-lg hover:bg-[#000000]/10 cursor-pointer mr-1"
                      aria-label={`Edit ${item.name}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleArchive(item)}
                      className="p-1.5 rounded-lg hover:bg-[#D51519]/15 text-[#D51519] cursor-pointer"
                      aria-label={`Archive ${item.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>}
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl border-2 border-[#000000] p-4 flex flex-col justify-between">
              <div className="flex items-start gap-3">
                <img
                  src={item.image_url || "/images/crave-monster-burger.jpg"}
                  alt={item.name}
                  className="w-16 h-16 rounded-xl object-contain bg-[#FFF9E7] border p-1 food-cutout shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <DietaryDot dietary={item.dietary} />
                    <span className="font-bold text-sm truncate">{item.name}</span>
                  </div>
                  <p className="font-display text-2xl text-[#D51519] mt-1">{formatINR(item.price_paise)}</p>
                  <p className="text-[11px] text-[#000000]/60">{catMap.get(item.category_id)?.name}{item.status !== "published" && " · " + item.status}</p>
                </div>
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t">
                <button
                  type="button"
                  disabled={isArchived(item)} onClick={() => handleToggleAvailability(item)}
                  className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full cursor-pointer ${
                    item.is_available ? "bg-green-700 text-white" : "bg-[#000000] text-[#FFF9E7]"
                  }`}
                >
                  {item.is_available ? "Available" : "Sold Out"}
                </button>
                {canEdit && <div className="flex gap-1">
                  {isArchived(item) ? restoreButton(item) : <>
                  <button type="button" onClick={() => openEdit(item)} className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => handleArchive(item)} className="p-1.5 rounded-lg hover:bg-red-100 text-[#D51519] cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>}
                  </div>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {canEdit && (creating || editing) && (
        <div className="fixed inset-0 z-[80] bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSave}
            className="bg-[#FFF9E7] rounded-2xl border-[3px] border-[#000000] w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b-2 border-[#000000]/15 pb-3">
              <h2 className="font-display text-2xl">
                {editing ? `EDIT ${editing.name}` : "ADD NEW MENU ITEM"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
                className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Product Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Category</label>
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id} disabled={isArchived(c)}>{c.name}{isArchived(c) ? " (Archived)" : !c.is_enabled || c.status !== "published" ? " (Hidden)" : ""}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Price (₹ INR)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.price_rupees}
                    onChange={(e) => setForm((f) => ({ ...f, price_rupees: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Dietary</label>
                  <select
                    value={form.dietary}
                    onChange={(e) => setForm((f) => ({ ...f, dietary: e.target.value as DietaryType }))}
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                  >
                    <option value="veg">Veg</option>
                    <option value="non_veg">Non-Veg</option>
                    <option value="egg">Contains Egg</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as "draft" | "published" }))}
                    className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                  >
                    <option value="draft">Save as Draft</option>
                    <option value="published">Published (Live)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={form.short_description}
                  onChange={(e) => setForm((f) => ({ ...f, short_description: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#000000] bg-white text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_available}
                    onChange={(e) => setForm((f) => ({ ...f, is_available: e.target.checked }))}
                  />
                  Available
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_signature}
                    onChange={(e) => setForm((f) => ({ ...f, is_signature: e.target.checked }))}
                  />
                  Signature Dish (Club Exclusives)
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t-2 border-[#000000]/15">
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
                className="px-4 py-2 rounded-lg border-2 border-[#000000] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="font-display inline-flex items-center gap-1.5 bg-[#D51519] text-[#FFF9E7] px-5 py-2 rounded-lg text-sm cursor-pointer"
              >
                <Save className="w-4 h-4" /> SAVE ITEM
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
