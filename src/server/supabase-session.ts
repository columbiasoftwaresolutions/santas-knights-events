import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { publicEnv, SESSION_COOKIE } from "./supabase-env";

// A client that acts as the visitor, through the session in their cookies. Make a new one for
// every request. Null when Supabase is not configured.
export async function sessionClient() {
  const store = await cookies();
  const env = publicEnv();
  if (!env) return null;
  return createServerClient(env.url, env.key, {
    cookieOptions: SESSION_COOKIE,
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Rendering cannot set cookies. The proxy has already refreshed the session by then.
        }
      },
    },
  });
}
