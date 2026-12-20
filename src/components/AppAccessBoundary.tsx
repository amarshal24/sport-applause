import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { isPublicPath, signInDestination } from '@/lib/appAccess';
import AgeGate from '@/components/AgeGate';
import { Button } from '@/components/ui/button';

const Checking = ({ label }: { label: string }) => (
  <div role="status" aria-label={label} className="min-h-screen bg-background flex items-center justify-center"><div className="h-10 w-10 animate-spin rounded-full border-b-2 border-primary" /></div>
);

export default function AppAccessBoundary() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const isPublic = isPublicPath(location.pathname);
  // '/' is public for visitors but is the app's home feed once signed in, so the age check covers it too.
  const needsAgeCheck = !!user && (!isPublic || location.pathname === '/');
  // Every member needs a date of birth on file before any app page opens.
  const birthDate = useQuery({
    queryKey: ['member-birth-date', user?.id],
    enabled: needsAgeCheck,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.from('member_birth_dates').select('user_id').eq('user_id', user!.id).maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });
  if (isPublic && !needsAgeCheck) return <Outlet />;
  if (loading) return <Checking label="Checking sign-in" />;
  if (!user) return <Navigate replace to={signInDestination(location.pathname + location.search + location.hash)} />;
  if (birthDate.isPending) return <Checking label="Checking your account" />;
  if (birthDate.isError) return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 p-4 text-center">
      <p className="text-muted-foreground">We couldn't check your account. Please try again.</p>
      <Button onClick={() => void birthDate.refetch()}>Try again</Button>
    </main>
  );
  if (!birthDate.data) return <AgeGate />;
  return <Outlet />;
}
