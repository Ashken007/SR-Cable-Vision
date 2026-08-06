import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 
  import.meta.env.VITE_SUPABASE_URL || 
  (typeof process !== 'undefined' && process.env ? process.env.SUPABASE_URL : '') || 
  'https://fhpctvlitkdrswljgkbw.supabase.co';

const supabaseAnonKey = 
  import.meta.env.VITE_SUPABASE_ANON_KEY || 
  (typeof process !== 'undefined' && process.env ? process.env.SUPABASE_ANON_KEY : '') || 
  'sb_publishable_l74z_Kf_drkhvexhfdLTRw_viFWrtmB';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const isSupabaseConfigured = (): boolean => {
  return Boolean(supabaseUrl && supabaseAnonKey);
};
