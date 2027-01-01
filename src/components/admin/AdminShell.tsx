"use client";
import { canAccessAdminPage } from "@/lib/admin-access";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  UtensilsCrossed,
  FolderTree,
  Package,
  PlusCircle,
  Globe,
  Image as ImageIcon,
  Tag,
  MessageSquare,
  ShoppingBag,
  FileText,
  BarChart3,
  Users,
  Settings,
  History,
  DatabaseBackup,
  LogOut,
  Menu,
  X,
  ExternalLink,
  PanelLeftClose,
} from "lucide-react";
import { CraveLogo } from "@/components/brand/CraveLogo";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { AppRole } from "@/types/database";

const NAV_GROUPS = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", href: "/admin", icon: LayoutDashboard }],
  },
  {
    title: "Menu Manager",
    items: [
      { label: "Menu Items", href: "/admin/menu/items", icon: UtensilsCrossed },
      { label: "Categories", href: "/admin/menu/categories", icon: FolderTree },
      { label: "Crave Box Combos", href: "/admin/menu/combos", icon: Package },
      { label: "Variants & Add-ons", href: "/admin/menu/addons", icon: PlusCircle },
    ],
  },
  {
    title: "Website & Brand",
    items: [
      { label: "Homepage Editor", href: "/admin/website/homepage", icon: Globe },
      { label: "Media Library", href: "/admin/media", icon: ImageIcon },
      { label: "Offers & Promos", href: "/admin/offers", icon: Tag },
      { label: "Reviews", href: "/admin/reviews", icon: MessageSquare },
      { label: "Online Ordering", href: "/admin/ordering", icon: ShoppingBag },
      { label: "PDF Menu Studio", href: "/admin/pdf-menu", icon: FileText },
    ],
  },
  {
    title: "Operations",
    items: [
      { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
      { label: "Users & Roles", href: "/admin/users", icon: Users },
      { label: "Brand & Store", href: "/admin/settings", icon: Settings },
      { label: "Activity Log", href: "/admin/activity", icon: History },
      { label: "Backup & Export", href: "/admin/backup", icon: DatabaseBackup },
    ],
  },
];

export function AdminShell({
  children,
  email,
  fullName,
  roles,
  isConfigured,
}: {
  children: React.ReactNode;
  email: string;
  fullName: string;
  roles: AppRole[];
  isConfigured: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#FFF9E7] text-[#000000] flex">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-[#000000] text-[#FFF9E7] flex flex-col border-r-4 border-[#D51519] transition-all duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${collapsed ? "lg:w-20" : "w-64"}`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/15 shrink-0">
          <Link href="/admin" className="truncate">
            {collapsed ? (
              <span className="font-display text-2xl text-[#D51519]">CC</span>
            ) : (
              <CraveLogo variant="nav" />
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-lg hover:bg-white/10 text-[#FFF9E7]/70 cursor-pointer"
            aria-label="Toggle sidebar width"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map(group => ({ ...group, items: group.items.filter(item => canAccessAdminPage(roles, item.href)) }))
            .filter(group => group.items.length > 0).map((group) => (
            <div key={group.title}>
              {!collapsed && (
                <p className="px-3 mb-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FFF9E7]/45">
                  {group.title}
                </p>
              )}
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname.startsWith(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        title={collapsed ? item.label : undefined}
                        className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
                          active
                            ? "bg-[#D51519] text-[#FFF9E7]"
                            : "text-[#FFF9E7]/80 hover:bg-white/10 hover:text-[#FFF9E7]"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-white/15 space-y-2 shrink-0">
          {!collapsed && (
            <div className="px-3 py-2 rounded-xl bg-white/5">
              <p className="text-xs font-bold truncate">{fullName}</p>
              <p className="text-[11px] text-[#FFF9E7]/60 truncate">{email}</p>
              <div className="flex gap-1 mt-1">
                {roles.map((r) => (
                  <span
                    key={r}
                    className="text-[9px] font-extrabold uppercase tracking-wider bg-[#D51519] text-[#FFF9E7] px-2 py-0.5 rounded-full"
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-[#D51519] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {!collapsed && "SIGN OUT"}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b-2 border-[#000000] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border-2 border-[#000000] hover:bg-[#FFF9E7]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="font-display text-lg sm:text-xl leading-none text-[#000000]">
                THE CRAVE CLUB — <span className="text-[#D51519]">ADMIN STUDIO</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#FFF9E7] border-2 border-[#000000] px-3 py-1.5 rounded-lg hover:bg-[#000000] hover:text-[#FFF9E7] transition-colors"
            >
              VIEW SITE <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        {!isConfigured && (
          <div className="bg-[#D51519] text-[#FFF9E7] px-4 sm:px-6 py-2.5 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
            <span>
              Supabase environment variables are not configured yet. Connect your project in{" "}
              <code className="bg-black/30 px-1.5 py-0.5 rounded">.env.local</code> to enable
              live authentication, database persistence and media uploads.
            </span>
            <Link
              href="/admin/backup"
              className="underline font-extrabold whitespace-nowrap"
            >
              Setup & Exports →
            </Link>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
