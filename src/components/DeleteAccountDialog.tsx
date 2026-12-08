import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DeleteAccountDialog = ({ open, onOpenChange }: Props) => {
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const close = (next: boolean) => {
    if (busy) return;
    if (!next) { setConfirmText(""); setError(""); }
    onOpenChange(next);
  };

  const deleteAccount = async () => {
    setBusy(true);
    setError("");
    const { data, error: invokeError } = await supabase.functions.invoke("delete-account", { body: { confirm: "DELETE" } });
    if (invokeError || !data?.deleted) {
      let message = "Your account could not be deleted. Please try again.";
      try {
        const body = await (invokeError as { context?: Response } | null)?.context?.json?.();
        if (typeof body?.message === "string") message = body.message;
      } catch { /* keep the default message */ }
      setError(message);
      setBusy(false);
      return;
    }
    // The account no longer exists; clear this device's session and return to the public site.
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    window.location.assign("/welcome");
  };

  return (
    <AlertDialog open={open} onOpenChange={close}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3 text-sm text-muted-foreground">
              <p>This permanently removes your profile, posts, videos, stories, podcasts, messages, friends and game progress. It cannot be undone.</p>
              <p>Any subscriptions you pay for, and memberships fans pay you for, are cancelled. Records of past payments are kept as required for accounting.</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <Label htmlFor="delete-account-confirm">Type DELETE to confirm</Label>
          <Input id="delete-account-confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" disabled={busy} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Keep my account</AlertDialogCancel>
          <Button variant="destructive" disabled={busy || confirmText !== "DELETE"} onClick={deleteAccount}>
            {busy ? "Deleting…" : "Delete account"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteAccountDialog;
