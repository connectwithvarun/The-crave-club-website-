import { cache } from "react";
import { canAccessAdminPage } from "./admin-access";
import { redirect } from "next/navigation";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import type { AppRole } from "@/types/database";

export interface AdminSession {
  userId: string;
  email: string;
  fullName: string;
  roles: AppRole[];
  isConfigured: boolean;
}

export const getAdminSession = cache(async function getAdminSession(): Promise<AdminSession | null> {
  if (!isSupabaseServerConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: profile }, { data: rolesRows }] = await Promise.all([
    supabase.from("profiles").select("full_name, is_active").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);

  if (!profile?.is_active) {
    return null;
  }

  const roles = (rolesRows ?? []).map((r) => r.role as AppRole);

  if (!canAccessAdminPage(roles, "/admin")) return null;

  return {
    userId: user.id,
    email: user.email ?? "",
    fullName: profile?.full_name ?? user.email?.split("@")[0] ?? "Admin",
    roles,
    isConfigured: true,
  };
});

export async function requireAdminPage(path: string) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login?error=unauthorized");
  if (!canAccessAdminPage(session.roles, path)) redirect("/admin");
  return session;
}
