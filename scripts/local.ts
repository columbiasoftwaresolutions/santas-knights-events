import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { parseEnv } from "node:util";

import { populateLocal } from "../src/server/events/local";
import { makeClient } from "../src/server/supabase";

// Use the project's CLI on Windows too, without invoking a shell or sourcing .env.local.
const pnpm = process.env.npm_execpath!;
const result = spawnSync(process.execPath, [pnpm, "exec", "supabase", "status", "-o", "env"], {
  encoding: "utf8",
});
if (result.status !== 0) {
  process.stderr.write(
    "Local Supabase is unavailable. Check docker ps and run pnpm local first.\n",
  );
  process.exit(1);
}
const status = parseEnv(result.stdout);
const url = status.API_URL;
const db = status.DB_URL;
const key = status.PUBLISHABLE_KEY || status.ANON_KEY;
const secret = status.SECRET_KEY || status.SERVICE_ROLE_KEY;
if (
  !url ||
  new URL(url).origin !== "http://127.0.0.1:34321" ||
  !db ||
  new URL(db).host !== "127.0.0.1:34322" ||
  !key ||
  !secret
) {
  throw new Error("Expected local Supabase on ports 34321 and 34322. Run pnpm local first.");
}

const admin = makeClient({ url, key: secret }).auth.admin;
const auth = makeClient({ url, key }).auth;
const password = "local-pass";

async function account(email: string) {
  const credentials = { email, password };
  const created = await admin.createUser({ ...credentials, email_confirm: true });
  if (
    created.error &&
    created.error.code !== "email_exists" &&
    created.error.code !== "user_already_exists"
  )
    throw created.error;
  const { data, error } = await auth.signInWithPassword(credentials);
  if (error) throw error;
  return { id: data.user.id, email };
}

async function checkAuth() {
  const email = `check-${randomUUID()}@example.org`;
  const { id } = await account(email);
  const { error } = await admin.deleteUser(id);
  if (error) throw error;
  const attempt = await auth.signInWithPassword({ email, password });
  if (attempt.error?.code !== "invalid_credentials")
    throw new Error("Expected deleted credentials to be refused");
  process.stdout.write("Local Auth passed creation, sign-in, deletion and refused sign-in.\n");
}

async function main() {
  const mode = process.argv[2];
  if (mode === "check") {
    await checkAuth();
  } else {
    const host = await account("host@example.org");
    const guest = await account("guest@example.org");
    const staff = await account("staff@example.org");
    await populateLocal(db!, host, guest, staff);
    process.stdout.write(
      "Local accounts use local-pass with host@example.org, guest@example.org or staff@example.org\n",
    );
    if (mode === "seed") return;
  }

  // Override every alias read by the server, even when Vercel settings are already present.
  const args = mode === "check" ? ["check"] : ["dev", "--hostname", "127.0.0.1"];
  const child = spawnSync(process.execPath, [pnpm, ...args], {
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: url,
      SUPABASE_URL: url,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
      SUPABASE_PUBLISHABLE_KEY: key,
      SUPABASE_SECRET_KEY: secret,
      SUPABASE_SERVICE_ROLE_KEY: secret,
      POSTGRES_URL: db,
      TEST_POSTGRES_URL: db,
      CRON_SECRET: "local-cron",
    },
  });
  process.exitCode = child.status ?? 1;
}

void main();
