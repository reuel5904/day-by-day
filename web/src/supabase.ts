import { createClient } from '@supabase/supabase-js';
import { fetchSupabase } from './cloud-sync';
import { SIGN_IN_KEY } from './sync-store';

// Publishable browser key. Database grants and row-level security protect history.
export const supabase = createClient(
  'https://tkuybjpgfmjzsbcpuaol.supabase.co',
  'sb_publishable_Uu-1D-PzLAfB8CcBseBJgA_hcr_OC5d',
  {
    auth: {
      storageKey: SIGN_IN_KEY,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'implicit',
    },
    global: { fetch: fetchSupabase },
  },
);
