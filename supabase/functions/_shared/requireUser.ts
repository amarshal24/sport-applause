import { createClient } from "npm:@supabase/supabase-js@2";

// Paid AI helpers must only run for signed-in members; the public app key alone is not a member session.
export async function requireUser(req: Request) {
  const token = req.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? "";
  if (!token) return null;
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
  const { data, error } = await supabase.auth.getUser(token);
  return error || !data.user ? null : data.user;
}
