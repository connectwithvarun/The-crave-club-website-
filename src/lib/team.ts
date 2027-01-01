import { z } from "zod";
import type { AppRole } from "@/types/database";

export const teamRoles = ["owner", "manager", "staff"] as const;
export type Grant = { id: string; user_id: string; role: AppRole };
export type Member = {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  updated_at: string;
  grants: Grant[];
};

const role = z.enum(teamRoles);
const change = z.discriminatedUnion("action", [
  z.object({ action: z.literal("grant"), role }),
  z.object({ action: z.literal("revoke"), role }),
  z.object({ action: z.literal("replace"), role, previous: role }),
  z.object({ action: z.literal("enable") }),
  z.object({ action: z.literal("disable") }),
]);

export type Change = z.infer<typeof change>;

export function validateChange(actor: string, target: Member, input: unknown) {
  const parsed = change.safeParse(input);
  if (!parsed.success || actor.toLowerCase() === target.id.toLowerCase()) return null;
  const request = parsed.data;
  const has = (name: AppRole) => target.grants.some(g => g.role === name);
  switch (request.action) {
    case "disable": return target.is_active ? request : null;
    case "enable": return !target.is_active ? request : null;
    case "grant": return has(request.role) ? null : request;
    case "revoke": return has(request.role) ? request : null;
    case "replace": return has(request.previous) && !has(request.role) ? request : null;
  }
}

export function version(member: Member) {
  return [member.updated_at, ...member.grants.map(g => g.id + ":" + g.role).sort()].join("|");
}
