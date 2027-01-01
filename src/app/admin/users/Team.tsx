"use client";

import { useConfirmation } from "@/components/brand/Confirmation";

import { useState } from "react";
import { teamRoles, version, type Change, type Member } from "@/lib/team";
import { UserPlus } from "lucide-react";
import { createTeamAccount, updateAccess } from "./actions";

const errors: Record<string, string> = {
  invalid: "Check the email, password and role.",
  password: "Choose a stronger password with at least 12 characters and at most 72 bytes.",
  duplicate: "This email already has an account. Use Manage access to change its role.",
  forbidden: "Only an active owner can create accounts.",
  unauthorized: "Please sign in again.",
  failed: "Supabase could not create the account. Check the email and password.",
  unavailable: "Could not verify owner access. Try again later.",
};
const uncertain = "Could not confirm creation. Refresh and check Team Accounts before trying again.";
const field = "mt-1 block w-full min-w-0 rounded-xl border-2 border-black bg-white px-3 py-2 text-base font-normal";

function choices(member: Member) {
  const items: { label: string; change: Change }[] = [];
  const missing = teamRoles.filter(role => !member.grants.some(g => g.role === role));
  for (const { role: previous } of member.grants) {
    for (const role of missing) {
      items.push({ label: "Change " + previous + " to " + role, change: { action: "replace", previous, role } });
    }
    items.push({ label: "Remove " + previous, change: { action: "revoke", role: previous } });
  }
  for (const role of missing) items.push({ label: "Grant " + role, change: { action: "grant", role } });
  items.push(member.is_active
    ? { label: "Disable access", change: { action: "disable" } }
    : { label: "Enable account", change: { action: "enable" } });
  return items;
}

export function Team({ members, actor }: { members: Member[]; actor: string }) {
  const { ask, confirmation } = useConfirmation();
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  async function create(form: HTMLFormElement) {
    if (busy) return;
    const values = new FormData(form);
    const email = String(values.get("email")).trim();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const code = await createTeamAccount(values);
      if (code === "created" || code === "unassigned") {
        setSearch("");
        setAdding(false);
        setMessage(code === "created"
          ? email + " can now sign in as " + values.get("role") + "."
          : email + " was created in Supabase Auth. Use Manage access below to finish assigning the role.");
      } else {
        setError(errors[code] ?? uncertain);
      }
    } catch {
      setError(uncertain);
    } finally {
      setBusy(false);
    }
  }
  const shown = members.filter(m => [m.email, m.full_name, m.id].some(s => s?.toLowerCase().includes(search.trim().toLowerCase())));

  async function apply(member: Member, item: ReturnType<typeof choices>[number]) {
    const { label, change } = item;
    const warning = "role" in change && change.role === "owner" && change.action !== "revoke"
      ? "\nOwner grants full control, including access to manage other users."
      : change.action === "enable" ? "\nAll assigned roles will take effect." : "";
    if (!(await ask({
      icon: "access", title: label + "?", action: "Confirm change",
      message: <>This will change access for <strong>{member.email}</strong>.{warning}</>,
    }))) return;
    setBusy(true);
    setMessage("");
    try {
      const ok = await updateAccess(member.id, version(member), change);
      setMessage(ok ? "Access updated for " + member.email + "." : "Could not save. Refresh to check the latest permissions.");
    } catch {
      setMessage("Could not confirm the change. Refresh to check the latest permissions.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bg-white rounded-2xl border-2 border-black p-5 space-y-4">
      {confirmation}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl">TEAM ACCOUNTS</h2>
        <input aria-label="Search accounts" placeholder="Search name, email or ID" value={search}
          onChange={e => setSearch(e.target.value)} className="rounded-xl border-2 border-black px-3 py-2 text-sm max-w-full" />
      </div>
      {!adding ? <button type="button" disabled={busy} onClick={() => {
        setAdding(true); setError(""); setMessage("");
      }} className="inline-flex items-center gap-2 rounded-xl bg-[#D51519] px-4 py-2 font-display text-lg text-[#FFF9E7]">
        <UserPlus size={18} /> Add team member
      </button> : (
        <form className="rounded-2xl border-2 border-black bg-[#FFF9E7] p-4 space-y-4" onSubmit={e => {
          e.preventDefault();
          void create(e.currentTarget);
        }}>
          <h3 className="font-display text-2xl">New team account</h3>
          <fieldset disabled={busy} className="grid min-w-0 gap-3 sm:grid-cols-2 text-sm font-bold">
            <label className="min-w-0">Email address
              <input name="email" type="email" autoComplete="off" required maxLength={254} className={field} />
            </label>
            <label className="min-w-0">Password
              <input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={72}
                placeholder="At least 12 characters" className={field} />
            </label>
            <label className="min-w-0">Role
              <select name="role" className={field} defaultValue="staff">
                <option value="staff">Staff</option>
                <option value="manager">Manager</option>
              </select>
            </label>
          </fieldset>
          <p className="text-xs">Check the email carefully. Supabase will mark it as confirmed and the team member can sign in immediately. No invitation email is sent.</p>
          {error && <p role="alert" className="text-sm font-bold text-[#B51215]">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => setAdding(false)}
              className="rounded-xl border-2 border-black px-4 py-2 text-sm font-bold">Cancel</button>
            <button type="submit" disabled={busy} className="rounded-xl bg-[#D51519] px-4 py-2 font-display text-lg text-[#FFF9E7] disabled:opacity-50">
              {busy ? "Creating…" : "Create account"}
            </button>
          </div>
        </form>
      )}
      <p className="text-xs text-black/70">Only enabled accounts with a role can enter Admin Studio. Disabling access keeps assigned roles.</p>
      <p role="status" className="text-sm font-bold empty:hidden">{message}</p>
      {!shown.length && <p className="text-sm">No matching accounts.</p>}
      {shown.map(m => {
        const options = choices(m);
        return (
          <div key={m.id + version(m)} className="border-t border-black/15 pt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 break-words">
              <p className="font-bold text-sm">{m.full_name} {m.id === actor && "(You)"}</p>
              <p className="text-xs text-black/70">{m.email}</p>
              <p className="mt-1 text-xs font-extrabold uppercase">
                {m.is_active ? "Enabled" : "Disabled"} · {m.grants.map(g => g.role).join(", ") || "No role"}
              </p>
            </div>
            {m.id === actor ? <span className="text-xs">Your own access is protected.</span> :
              <form className="flex flex-wrap gap-2 max-w-full" onSubmit={e => {
                e.preventDefault();
                const index = new FormData(e.currentTarget).get("choice");
                if (!busy && index) void apply(m, options[Number(index)]);
              }}>
                <select name="choice" required defaultValue="" disabled={busy} aria-label={"Change access for " + m.email}
                  className="border-2 border-black rounded-xl p-2 text-xs font-bold max-w-full">
                  <option value="" disabled>Manage access</option>
                  {options.map((item, i) => <option key={item.label} value={i}>{item.label}</option>)}
                </select>
                <button disabled={busy} className="rounded-xl bg-black text-[#FFF9E7] text-xs font-extrabold px-4 py-2 disabled:opacity-50">APPLY</button>
              </form>}
          </div>
        );
      })}
    </section>
  );
}
