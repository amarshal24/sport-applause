import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { validateNewPassword } from "@/lib/passwordReset";

// Captured at load: the reset link's details are removed from the address once the session is created.
const arrivedFromResetLink = typeof window !== "undefined" && /type=recovery|error=|code=/.test(window.location.hash + window.location.search);

const ResetPassword = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    const linkFailed = /error=/.test(window.location.hash + window.location.search);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (event === "PASSWORD_RECOVERY" || (session && arrivedFromResetLink && !linkFailed)) setStatus("ready");
    });
    void supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      if (data.session && arrivedFromResetLink && !linkFailed) setStatus("ready");
    });
    // A link that never produces a session is expired, already used or not a reset link.
    const timer = window.setTimeout(() => { if (alive) setStatus((s) => (s === "checking" ? "invalid" : s)); }, linkFailed || !arrivedFromResetLink ? 0 : 6000);
    return () => { alive = false; subscription.unsubscribe(); window.clearTimeout(timer); };
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { session } } = await supabase.auth.getSession();
    const problem = validateNewPassword(password, confirm, session?.user?.email);
    if (problem) { setError(problem); return; }
    setError("");
    setSaving(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (!updateError) {
      // Sign out every other device so anyone who had the old password loses access.
      await supabase.auth.signOut({ scope: "others" }).catch(() => undefined);
    }
    setSaving(false);
    if (updateError) { setError(updateError.message || "Your password could not be changed. Please try again."); return; }
    toast.success("Password changed", { description: "You're signed in with your new password." });
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-primary/10 rounded-full blur-3xl" />
      </div>
      <Card className="w-full max-w-md relative z-10">
        <CardHeader>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">⚡️</span>
            <span className="text-xl font-bold">U⚡️Sportz</span>
          </div>
          <CardTitle>{status === "invalid" ? "This reset link doesn't work" : "Choose a new password"}</CardTitle>
          <CardDescription>
            {status === "invalid"
              ? "The link may have expired or already been used. Request a new one and try again."
              : status === "checking" ? "Checking your reset link…" : "Enter a new password for your account."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {status === "invalid" && (
            <Button asChild className="w-full"><Link to="/auth">Back to sign in</Link></Button>
          )}
          {status === "checking" && (
            <div role="status" aria-label="Checking your reset link" className="flex justify-center py-6">
              <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
            </div>
          )}
          {status === "ready" && (
            <form onSubmit={save} className="space-y-4" noValidate>
              <div>
                <Label htmlFor="new-password">New password</Label>
                <Input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={128} />
              </div>
              <div>
                <Label htmlFor="confirm-password">Confirm new password</Label>
                <Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} maxLength={128} />
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={saving}>{saving ? "Saving…" : "Save new password"}</Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ResetPassword;
