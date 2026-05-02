import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getSupabaseCredentials } from "@/lib/env";
import type { Database } from "@/types/database";

export function createServerSupabaseClient() {
  const cookieStore = cookies();
  const mutableCookieStore = cookieStore as unknown as {
    set: (cookie: { name: string; value: string } & CookieOptions) => void;
  };
  const { url, anonKey } = getSupabaseCredentials();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        try {
          mutableCookieStore.set({ name, value, ...options });
        } catch {
          // Cookie writes are handled by middleware during page renders.
        }
      },
      remove(name: string, options: CookieOptions) {
        try {
          mutableCookieStore.set({
            name,
            value: "",
            ...options,
            maxAge: 0,
          });
        } catch {
          // Cookie writes are handled by middleware during page renders.
        }
      },
    },
  });
}
