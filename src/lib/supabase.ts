import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type SupabaseConfig = {
  url: string;
  anonKey: string;
};

const CONFIG_KEY = 'ccc-new-glory-supabase-config';

export function readSupabaseConfig(): SupabaseConfig | null {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as SupabaseConfig;
    if (!value.url || !value.anonKey) return null;
    return value;
  } catch {
    return null;
  }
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
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    clientKey = key;
  }
  return client;
}

export const MEDIA_BUCKET = 'church-media';
