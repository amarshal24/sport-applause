import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const PENDING_INVITE_KEY = "pending_invite_code";

let redeemInFlight = false;

export function stashInviteCode(code: string | null | undefined) {
  if (!code?.trim()) return;
  sessionStorage.setItem(PENDING_INVITE_KEY, code.trim().toUpperCase());
}

export function peekPendingInviteCode(): string | null {
  return sessionStorage.getItem(PENDING_INVITE_KEY);
}

export function clearPendingInviteCode() {
  sessionStorage.removeItem(PENDING_INVITE_KEY);
}

export async function lookupPendingInvite(code: string) {
  const normalized = code.trim().toUpperCase();
  const { data, error } = await supabase
    .from("app_invites")
    .select("id, invite_code, inviter_id, invitee_email, status")
    .eq("invite_code", normalized)
    .eq("status", "pending")
    .maybeSingle();

  if (error) {
    console.error("Error looking up invite:", error);
    return null;
  }
  return data;
}

/**
 * Marks a pending invite as used and creates an accepted friendship
 * between the invitee and the inviter.
 */
export async function redeemAppInvite(
  code: string,
  _userId: string,
): Promise<{ ok: boolean; message?: string }> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { ok: false, message: "Missing invite code" };
  }

  // Redemption is checked on the server: it needs the code and, for invites
  // addressed to an email, an account that has proven it owns that address.
  const { data, error } = await supabase.rpc("redeem_app_invite", { _invite_code: normalized });
  if (error) {
    console.error("Error redeeming invite:", error);
    return { ok: false, message: "Failed to redeem invite" };
  }
  if (data === "ok") return { ok: true };
  if (data === "own_invite") return { ok: false, message: "You can't redeem your own invite" };
  if (data === "email_unverified") {
    return { ok: false, message: "This invite is for a specific email. Sign in with Google using that address to accept it." };
  }
  return { ok: false, message: "Invite not found or already used" };
}

/** Redeems a stashed invite code after auth. Safe to call multiple times. */
export async function redeemPendingInviteIfAny(userId: string): Promise<boolean> {
  const code = peekPendingInviteCode();
  if (!code || redeemInFlight) return false;

  redeemInFlight = true;
  try {
    const result = await redeemAppInvite(code, userId);
    if (result.ok) {
      clearPendingInviteCode();
      toast.success("Invite accepted!", {
        description: "You're now friends. Head to Games to play together.",
      });
      return true;
    }

    // Definitive failures — drop the code so we don't keep retrying
    if (
      result.message?.includes("not found") ||
      result.message?.includes("already used") ||
      result.message?.includes("own invite") ||
      result.message?.includes("specific email")
    ) {
      clearPendingInviteCode();
      toast.error(result.message);
    } else if (result.message) {
      toast.error(result.message);
    }
    return false;
  } finally {
    redeemInFlight = false;
  }
}
