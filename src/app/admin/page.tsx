import { getEventCounts } from "@/lib/analytics";
import { getAdminMenu } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/auth";
import { canManageMenu } from "@/lib/admin-access";
import React from "react";
import Link from "next/link";
import {
  UtensilsCrossed,
  FolderTree,
  CheckCircle2,
  XCircle,
  Sparkles,
  Tag,
  Download,
  ExternalLink,
  Plus,
  Globe,
  FileText,
  ShoppingBag,
} from "lucide-react";
import { getPublicSiteData } from "@/lib/data";
import { getActivity } from "@/lib/activity";
import { ActivityRows } from "@/components/admin/ActivityRows";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await requireAdminPage("/admin");
  const canEdit = canManageMenu(session.roles);
  const [data, menu, eventCounts, activity] = await Promise.all([
    getPublicSiteData(),
    canEdit ? getAdminMenu() : null,
    canEdit ? getEventCounts() : null,
    canEdit ? getActivity(1, 8) : null,
  ]);
  const currentItems = (menu ?? data).menuItems.filter(item => !item.deleted_at && item.status !== "archived");
  const currentCategories = (menu ?? data).categories.filter(cat => !cat.deleted_at && cat.status !== "archived");

  const availableCount = currentItems.filter((i) => i.is_available).length;
  const soldOutCount = currentItems.filter((i) => !i.is_available).length;
  const signatureCount = currentItems.filter((i) => i.is_signature).length;

  const stats = [
    { label: "Total Menu Items", value: currentItems.length, icon: UtensilsCrossed, accent: "bg-[#000000] text-[#FFF9E7]" },
    { label: "Categories", value: currentCategories.length, icon: FolderTree, accent: "bg-[#D51519] text-[#FFF9E7]" },
    { label: "Available Items", value: availableCount, icon: CheckCircle2, accent: "bg-white text-[#000000]" },
    { label: "Sold Out", value: soldOutCount, icon: XCircle, accent: "bg-white text-[#D51519]" },
    { label: "Signature Dishes", value: signatureCount, icon: Sparkles, accent: "bg-white text-[#000000]" },
    { label: "Active Offers", value: data.promotions.length, icon: Tag, accent: "bg-white text-[#000000]" },
    { label: "Homepage Views", value: eventCounts?.page_view ?? "—", icon: Globe, accent: "bg-white text-[#000000]" },
    { label: "PDF Downloads", value: eventCounts?.pdf_download ?? "—", icon: Download, accent: "bg-white text-[#000000]" },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-block bg-[#D51519] text-[#FFF9E7] text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full mb-2">
            {data.store.launch_status === "pre_launch" ? "PRE-LAUNCH MODE" : "LIVE MODE"}
          </span>
          <h1 className="font-display text-4xl sm:text-5xl text-[#000000] leading-none">
            DASHBOARD OVERVIEW
          </h1>
          <p className="text-sm text-[#000000]/70 mt-1">
            Data source: <strong className="uppercase">{data.dataSource}</strong> • {canEdit && !eventCounts ? "Analytics unavailable. Refresh to retry." : "Connected to live site data."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canEdit && <Link
            href="/admin/menu/items"
            className="font-display inline-flex items-center gap-1.5 bg-[#D51519] text-[#FFF9E7] px-4 py-2 rounded-xl text-sm hover:bg-[#000000] transition-colors"
          >
            <Plus className="w-4 h-4" /> ADD MENU ITEM
          </Link>}
          <a
            href="/api/menu-pdf"
            className="font-display inline-flex items-center gap-1.5 bg-[#000000] text-[#FFF9E7] px-4 py-2 rounded-xl text-sm hover:bg-[#D51519] transition-colors"
          >
            <FileText className="w-4 h-4" /> DOWNLOAD PDF
          </a>
        </div>
      </div>

      {/* Stat Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(canEdit ? stats : stats.slice(0, 6)).map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className={`rounded-2xl border-2 border-[#000000] p-4 flex flex-col justify-between poster-shadow-black ${s.accent}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                  {s.label}
                </span>
                <Icon className="w-4 h-4 opacity-80" />
              </div>
              <p className="font-display text-4xl leading-none">{s.value}</p>
            </div>
          );
        })}
      </div>

      {/* Quick Actions + Ordering Status */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border-2 border-[#000000] p-5">
          <h2 className="font-display text-2xl mb-4">QUICK ACTIONS</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: canEdit ? "Edit Prices" : "Availability", href: "/admin/menu/items", icon: UtensilsCrossed },
              { label: "Homepage Editor", href: "/admin/website/homepage", icon: Globe },
              { label: "Upload Photos", href: "/admin/media", icon: Plus },
              { label: "Create Offer", href: "/admin/offers", icon: Tag },
              { label: "Ordering Links", href: "/admin/ordering", icon: ShoppingBag },
              { label: "View Public Site", href: "/", icon: ExternalLink },
            ].filter(a => canEdit || a.href === "/" || a.href === "/admin/menu/items").map((a) => {
              const Icon = a.icon;
              return (
                <Link
                  key={a.label}
                  href={a.href}
                  className="p-3.5 rounded-xl bg-[#FFF9E7] border-2 border-[#000000] hover:bg-[#D51519] hover:text-[#FFF9E7] transition-colors flex flex-col gap-2"
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-bold text-xs uppercase tracking-wider">{a.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {canEdit && <div className="lg:col-span-5 bg-white rounded-2xl border-2 border-[#000000] p-5">
          <h2 className="font-display text-2xl mb-4">ORDERING PLATFORMS</h2>
          <div className="space-y-2.5">
            {data.orderingPlatforms.map((p) => {
              const clicks = p.platform_key === "swiggy" ? eventCounts?.swiggy_click
                : p.platform_key === "zomato" ? eventCounts?.zomato_click
                : p.platform_key === "whatsapp" ? eventCounts?.whatsapp_click : undefined;
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#FFF9E7] border border-[#000000]/20"
                >
                  <div>
                    <p className="font-bold text-sm">{p.display_name}</p>
                    <p className="text-[11px] text-[#000000]/60">{clicks == null ? "Clicks unavailable" : clicks + " recorded link clicks"}</p>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${
                      p.is_enabled && (p.url || p.whatsapp_number)
                        ? "bg-green-700 text-white"
                        : "bg-[#000000] text-[#FFF9E7]"
                    }`}
                  >
                    {p.is_enabled && (p.url || p.whatsapp_number) ? "LIVE" : "COMING SOON"}
                  </span>
                </div>
              );
            })}
          </div>
          <Link
            href="/admin/ordering"
            className="inline-block mt-4 text-xs font-extrabold uppercase text-[#D51519] hover:underline"
          >
            Configure Swiggy, Zomato & WhatsApp →
          </Link>
        </div>}
      </div>

      {/* Recent Activity */}
      {canEdit && <div className="bg-white rounded-2xl border-2 border-[#000000] p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl">RECENT ADMIN ACTIVITY</h2>
          <Link href="/admin/activity" className="text-xs font-bold text-[#D51519] hover:underline">
            View Full Log →
          </Link>
        </div>
        {activity?.rows.length ? (
          <ActivityRows rows={activity.rows} />
        ) : (
          <p className="text-sm text-[#000000]/60 py-6 text-center">
            {activity ? "No recorded admin activity yet." : "Activity unavailable. Refresh to retry."}
          </p>
        )}
      </div>}
    </div>
  );
}
