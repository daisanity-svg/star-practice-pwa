import { createClient } from '@supabase/supabase-js';

// The public client key identifies the original project. RLS scopes all family data.
export const familyClient = createClient('https://bcokwankuvnxxdshooik.supabase.co','sb_publishable_IBkmfg_YzCvdxjQFejrsaQ_LjG3xHtT', {
  auth: { storageKey: 'star-family-auth', detectSessionInUrl: true }
});
