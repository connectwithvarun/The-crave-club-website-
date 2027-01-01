import { requireAdminPage } from "@/lib/auth";
import React from "react";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Grant, Member } from "@/lib/team";
import { Team } from "./Team";

async function loadTeam() {
  const db = await createClient();
  const members = new Map<string, Member>();
  for (let start = 0; ; start += 250) {
    const { data, error } = await db.from("profiles")
      .select("id,email,full_name,is_active,updated_at").order("email").range(start, start + 249);
    if (error) return null;
    for (const profile of data) members.set(profile.id, { ...profile, grants: [] });
    if (data.length < 250) break;
  }
  for (let start = 0; ; start += 250) {
    const { data, error } = await db.from("user_roles")
      .select("id,user_id,role").order("id").range(start, start + 249);
    if (error) return null;
    for (const grant of data as Grant[]) members.get(grant.user_id)?.grants.push(grant);
    if (data.length < 250) break;
  }
  return [...members.values()];
}

export default async function AdminUsersPage() {
  const session = await requireAdminPage("/admin/users");
  const members = await loadTeam();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">USERS & ROLES</h1>
        <p className="text-sm text-[#000000]/70">
          Role-based access control enforced by Supabase Row Level Security (<code className="font-bold">public.user_roles</code>).
        </p>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        {[
          { role: "OWNER", desc: "Full access to website, menu, pricing, users, brand settings, analytics, backups and security." },
          { role: "MANAGER", desc: "Manage menu items, availability, offers, reviews, ordering links and analytics." },
          { role: "STAFF", desc: "Toggle product availability and sold-out status during daily service." },
        ].map((r) => (
          <div key={r.role} className="bg-white rounded-2xl border-2 border-[#000000] p-5 space-y-2">
            <div className="inline-flex items-center gap-1.5 bg-[#000000] text-[#FFF9E7] text-xs font-extrabold px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5 text-[#D51519]" /> {r.role}
            </div>
            <p className="text-xs text-[#000000]/75 leading-relaxed">{r.desc}</p>
          </div>
        ))}
      </div>
      {members ? <Team members={members} actor={session.userId} /> :
        <p role="alert">Team accounts could not be loaded. Refresh to try again.</p>}
    </div>
  );
}
