
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type SupabaseConfig = {
  url: string;
  anonKey: string;
};

const CONFIG_KEY = 'ccc-new-glory-supabase-config';

const PUBLIC_SUPABASE_CONFIG: SupabaseConfig = {
  url: 'https://ephsdrtbznuhaxbqbzqs.supabase.co',
  anonKey: 'sb_publishable_ADphZMjhF3eoHiSNt_UFvQ_eJ599NMp',
};

export function readSupabaseConfig(): SupabaseConfig | null {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) {
      const value = JSON.parse(raw) as SupabaseConfig;
      if (value.url && value.anonKey) return value;
    }
  } catch {
    // Use public configuration if local storage is unavailable.
  }

  return PUBLIC_SUPABASE_CONFIG;
}

export function saveSupabaseConfig(config: SupabaseConfig) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

export function clearSupabaseConfig() {
  localStorage.removeItem(CONFIG_KEY);
}

let client: SupabaseClient | null = null;
let clientKey = '';

export function getSupabase(): SupabaseClient | null {
  const config = readSupabaseConfig();
  if (!config) return null;

  const key = config.url + '|' + config.anonKey;

  if (!client || clientKey !== key) {
    client = createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    clientKey = key;
  }

  return client;
}

export const MEDIA_BUCKET = 'church-media';
