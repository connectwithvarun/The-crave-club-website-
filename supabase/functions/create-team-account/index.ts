import { handle } from "./handler.ts";

Deno.serve((request: Request) => handle(request, {
  url: Deno.env.get("SUPABASE_URL")!,
  anon: Deno.env.get("SUPABASE_ANON_KEY")!,
  secret: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
}));
