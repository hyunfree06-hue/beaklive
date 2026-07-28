import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "@/lib/types/database";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error("AUTH_CONFIG_MISSING");
  }

  return createBrowserClient<Database>(url, anonKey);
}

export function tryCreateClient() {
  try {
    return createClient();
  } catch {
    return null;
  }
}
