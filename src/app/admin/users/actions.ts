"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { validateChange, version, type Change } from "@/lib/team";

export async function createTeamAccount(form: FormData) {
  await requireAdminPage("/admin/users");
  const input = z.object({
    email: z.string().trim().email().max(254),
    password: z.string().min(12).max(72),
    role: z.enum(["staff", "manager"]),
  }).safeParse({ email: form.get("email"), password: form.get("password"), role: form.get("role") });
  if (!input.success) return "invalid";
  const db = await createClient();
  const { data, error } = await db.functions.invoke("create-team-account", { body: input.data });
  const result = error ? await error.context?.json?.().catch(() => null) : data;
  revalidatePath("/admin/users");
  return typeof result?.code === "string" ? result.code as string : "unknown";
}

export async function updateAccess(id: string, expected: string, input: Change) {
  const session = await requireAdminPage("/admin/users");
  if (!z.string().uuid().safeParse(id).success) return false;
  const db = await createClient();
  const [profile, roles] = await Promise.all([
    db.from("profiles").select("id,email,full_name,is_active,updated_at").eq("id", id).single(),
    db.from("user_roles").select("id,user_id,role").eq("user_id", id),
  ]);
  if (!profile.data || !roles.data) return false;
  const target = { ...profile.data, grants: roles.data };
  const change = validateChange(session.userId, target, input);
  if (!change || version(target) !== expected) return false;

  const actor = session.userId;
  const mutate = () => {
    if (change.action === "enable" || change.action === "disable") {
      return db.from("profiles").update({ is_active: change.action === "enable" })
        .eq("id", id).eq("updated_at", target.updated_at);
    }
    if (change.action === "grant") {
      return db.from("user_roles").insert({ user_id: id, role: change.role, granted_by: actor });
    }
    const previous = change.action === "replace" ? change.previous : change.role;
    const grant = target.grants.find(g => g.role === previous)!;
    const table = db.from("user_roles");
    const query = change.action === "revoke" ? table.delete()
      : table.update({ role: change.role, granted_by: actor });
    return query.eq("id", grant.id).eq("user_id", id).eq("role", previous);
  };
  const result = await mutate().select("id").single();
  if (!result.data || result.error) return false;
  revalidatePath("/admin/users");
  return true;
}
