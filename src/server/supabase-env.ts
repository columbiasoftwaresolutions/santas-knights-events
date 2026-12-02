// Where the Supabase settings come from. No imports, so the proxy can use it too.
// Vercel's Supabase integration sets several of these names, and `||` skips empty ones.

export interface SupabaseEnv {
  url: string;
  key: string;
}

const env = (url: string | undefined, key: string | undefined): SupabaseEnv | null =>
  url && key ? { url, key } : null;

// The publishable key. Row-level security applies.
export function publicEnv(): SupabaseEnv | null {
  return env(
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY,
  );
}

// No code in the browser reads the session, so scripts there cannot either.
export const SESSION_COOKIE = { httpOnly: true, secure: process.env.NODE_ENV === "production" };

// The secret key, which bypasses row-level security. Never send it to the browser or log it.
export function adminEnv(): SupabaseEnv | null {
  return env(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}
