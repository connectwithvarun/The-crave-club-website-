type Config = { url: string; anon: string; secret: string };

export async function handle(req: Request, config: Config, send = fetch) {
  const reply = (code: string, status: number) =>
    Response.json({ code }, { status, headers: { "Cache-Control": "no-store" } });
  if (req.method !== "POST") return reply("method", 405);
  const authorization = req.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return reply("unauthorized", 401);
  const headers = { apikey: config.anon, authorization, "Content-Type": "application/json" };
  try {
    // Resolve identity through Auth. Never accept an actor or role grant from metadata.
    const auth = await send(config.url + "/auth/v1/user", { headers });
    if (!auth.ok) return reply("unauthorized", 401);
    const { id } = await auth.json();
    if (!id) return reply("unauthorized", 401);
    const rest = config.url + "/rest/v1/user_roles";
    const owner = await send(rest + "?select=role,profiles!user_roles_user_id_fkey!inner(is_active)" +
      "&user_id=eq." + encodeURIComponent(id) + "&role=eq.owner&profiles.is_active=eq.true", { headers });
    if (!owner.ok) return reply("unavailable", 503);
    const [grant] = await owner.json();
    if (grant?.role !== "owner" || grant.profiles?.is_active !== true) return reply("forbidden", 403);

    const input = await req.json().catch(() => null);
    const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
    const { password, role } = input ?? {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        !["manager", "staff"].includes(role)) return reply("invalid", 400);
    if (typeof password !== "string" || password.length < 12 ||
        new TextEncoder().encode(password).length > 72) return reply("password", 400);

    // The privileged credential is used exclusively for creating a new Auth identity.
    const result = await send(config.url + "/auth/v1/admin/users", {
      method: "POST",
      headers: { apikey: config.secret, authorization: "Bearer " + config.secret, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, email_confirm: true }),
    });
    const created = await result.json();
    if (!result.ok) {
      if (["email_exists", "user_already_exists"].includes(created.code)) return reply("duplicate", 409);
      if (created.code === "weak_password") return reply("password", 400);
      return reply("failed", 422);
    }
    if (!created.id || created.email !== email || created.id === id) return reply("unknown", 502);

    // Use the owner's session for RLS and the activity log. Never delete a user
    // on a failed grant. The owner can retry from the existing account row.
    const saved = await send(rest, {
      method: "POST", headers,
      body: JSON.stringify({ user_id: created.id, role, granted_by: id }),
    });
    return saved.ok ? reply("created", 201) : reply("unassigned", 409);
  } catch {
    return reply("unknown", 502);
  }
}
