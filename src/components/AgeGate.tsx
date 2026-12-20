import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MIN_MEMBER_AGE, birthDateProblem, rememberUnderAge, tooYoungMessage, underAgeBlocked } from '@/lib/ageCheck';

/** Shown to a signed-in member with no date of birth on file, before any app page. */
export default function AgeGate() {
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();
  const [birthDate, setBirthDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [blocked, setBlocked] = useState(underAgeBlocked);

  const refuse = () => { rememberUnderAge(); setBlocked(true); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = birthDateProblem(birthDate);
    if (problem) {
      if (problem === tooYoungMessage) refuse(); else setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    const { data, error: rpcError } = await supabase.rpc('set_my_birth_date', { _birth_date: birthDate });
    setSaving(false);
    if (rpcError) return setError("We couldn't save that. Please try again.");
    if (data === 'too_young') return refuse();
    if (data !== 'ok') return setError('Enter a valid date of birth');
    await queryClient.invalidateQueries({ queryKey: ['member-birth-date', user?.id] });
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 space-y-4">
        {blocked ? (
          <>
            <h1 className="text-2xl font-bold">Sorry, you can't use U⚡️Sportz yet</h1>
            <p className="text-muted-foreground">{tooYoungMessage}</p>
            <p className="text-sm text-muted-foreground">
              Entered the wrong date? Email{' '}
              <a className="text-primary underline" href="mailto:support@usportz.com">support@usportz.com</a>.
            </p>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <h1 className="text-2xl font-bold">Confirm your date of birth</h1>
            <p className="text-muted-foreground">
              U⚡️Sportz is for people aged {MIN_MEMBER_AGE} and over. Your date of birth stays private and is never shown on your profile.
            </p>
            <div>
              <Label htmlFor="gate-birth-date">Date of birth</Label>
              <Input id="gate-birth-date" type="date" value={birthDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setBirthDate(e.target.value)} />
              {error && <p role="alert" className="text-sm text-destructive mt-1">{error}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={saving}>{saving ? 'Saving…' : 'Continue'}</Button>
          </form>
        )}
        <Button type="button" variant="outline" className="w-full" onClick={() => void signOut()}>Sign out</Button>
      </div>
    </main>
  );
}
