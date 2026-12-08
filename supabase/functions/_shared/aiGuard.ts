import { createClient } from "npm:@supabase/supabase-js@2";
import { requireUser } from "./requireUser.ts";
import { AI_DAILY_LIMITS, type AiEndpoint } from "./aiInputRules.ts";

const MAX_BODY_BYTES = 8_000;
const json = (status: number, body: unknown, cors: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

/**
 * Gate for a paid AI endpoint: signed-in user, bounded request body, and an atomic per-user daily limit.
 * Fails CLOSED: if the usage counter cannot be reached, the AI call is refused so cost can never be unbounded.
 * Returns the parsed JSON body on success, or a Response to return immediately.
 */
export async function guardAiRequest(req: Request, endpoint: AiEndpoint, cors: Record<string, string>): Promise<{ body: unknown } | Response> {
  const user = await requireUser(req);
  if (!user) return json(401, { error: "Sign in required" }, cors);

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json(413, { error: "Request too large" }, cors);
  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) return json(413, { error: "Request too large" }, cors);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return json(400, { error: "Invalid JSON" }, cors); }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await admin.rpc("consume_ai_call", { p_user: user.id, p_endpoint: endpoint, p_limit: AI_DAILY_LIMITS[endpoint] });
  if (error || !data) return json(503, { error: "This feature is temporarily unavailable. Please try again later." }, cors);
  if (data.allowed !== true) return json(429, { error: "Daily limit reached for this feature. Please try again tomorrow." }, cors);
  return { body };
}
