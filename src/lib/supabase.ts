import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

import { env, hasSupabaseConfig } from "@/lib/env";

const fallbackUrl = "https://placeholder.supabase.co";
const fallbackKey = "public-anon-key";

export const supabase = createClient(
  hasSupabaseConfig() ? env.supabaseUrl : fallbackUrl,
  hasSupabaseConfig() ? env.supabaseAnonKey : fallbackKey,
  {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  },
);
