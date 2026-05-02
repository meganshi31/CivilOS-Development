"use client";

import { createBrowserClient } from "@supabase/ssr";

import { getSupabaseCredentials } from "@/lib/env";
import type { Database } from "@/types/database";

let browserClient: ReturnType<typeof createBrowserClient<Database>> | undefined;

export function getSupabaseBrowserClient() {
  if (!browserClient) {
    const { url, anonKey } = getSupabaseCredentials();
    browserClient = createBrowserClient<Database>(url, anonKey);
  }

  return browserClient;
}
