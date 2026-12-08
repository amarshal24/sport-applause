import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { MIN_PASSWORD_LENGTH, validateNewPassword } from "@/lib/passwordRules";
import { toast } from "sonner";

// Landing page for the password-reset email link. The link signs the member in with a short-lived recovery
// session; this page is where they choose the new password (Auth.tsx would otherwise send them straight home).
export default function ResetPassword() {
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [email, setEmail] = useState<string>();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    const accept = (session: { user?: { email?: string } } | null) => {
      if (!alive || !session) return;
      setEmail(session.user?.email);
      setState("ready");
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) accept(session);
    });
    // The recovery link is processed asynchronously by the client; give it a moment before declaring it invalid.
    void supabase.auth.getSession().then(({ data }) => accept(data.session));
    const timer = window.setTimeout(() => { if (alive) setState(s => (s === "checking" ? "invalid" : s)); }, 4000);
    return () => { alive = false; subscription.unsubscribe(); window.clearTimeout(timer); };
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const problem = validateNewPassword(password, email);
    if (problem) { setError(problem); return; }
    if (password !== confirm) { setError("Passwords do not match"); return; }
    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) { setError(updateError.message || "Could not update your password. Please request a new link."); return; }
      // Sign out every other device so anyone who had the old password loses access.
      await supabase.auth.signOut({ scope: "others" }).catch(() => undefined);
      toast.success("Password updated");
      navigate("/", { replace: true });
    } catch {
      setError("Could not update your password. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-background px-5 py-20">
      <div className="max-w-md mx-auto space-y-6">
        <Link to="/welcome" className="text-2xl font-display">U⚡️Sportz</Link>
        <h1 className="text-3xl">Choose a new password</h1>
        {state === "checking" && <p role="status" className="text-muted-foreground">Checking your reset link…</p>}
        {state === "invalid" && (
          <div className="space-y-4">
            <p role="alert" className="text-destructive">This reset link is invalid or has expired. Request a new one from the sign-in page.</p>
            <Button asChild><Link to="/auth">Back to sign in</Link></Button>
          </div>
        )}
        {state === "ready" && (
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">New password</Label>
              <Input id="new-password" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} />
              <p className="text-xs text-muted-foreground">At least {MIN_PASSWORD_LENGTH} characters. Avoid common passwords.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input id="confirm-password" type="password" autoComplete="new-password" required maxLength={128} value={confirm} onChange={e => setConfirm(e.target.value)} />
            </div>
            {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Update password"}</Button>
          </form>
        )}
      </div>
    </main>
  );
}
