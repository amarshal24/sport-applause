import { supabase } from '@/integrations/supabase/client';

export const UNDER_18_MESSAGE = "This member is under 18, so only friends they've accepted can message them.";

/** True when the signed-in member may send this member a direct message (the database enforces the same rule). */
export async function canDirectMessage(recipientId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('can_direct_message', { _recipient: recipientId });
  return !error && data === true;
}
