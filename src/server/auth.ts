import "server-only";

// The one place the app asks who is signed in. Supabase Auth is behind it and can be
// replaced without touching anything else.
export interface Account {
  id: string;
  email: string;
}

export async function currentAccount(): Promise<Account | null> {
  return null;
}
