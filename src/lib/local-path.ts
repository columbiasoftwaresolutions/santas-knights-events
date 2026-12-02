// The only values `next` may take after sign-in: a path on this site. Anything a browser would
// resolve to another host ("//evil.example", "/\evil.example") becomes "/".
const BASE = "https://local.invalid";

export function localPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || !URL.canParse(value, BASE)) return "/";
  const url = new URL(value, BASE);
  // "/.//evil.example" stays on this host but normalizes to a path that would not.
  if (url.origin !== BASE || url.pathname.startsWith("//")) return "/";
  return url.pathname + url.search + url.hash;
}
