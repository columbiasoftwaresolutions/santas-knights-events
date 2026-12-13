import { afterAll, beforeAll, expect, it } from "vitest";

import { roles, testDatabase } from "../../src/server/events/test-support";

const { db, setup, close } = testDatabase();
beforeAll(setup, 20_000);
afterAll(close);

it.each(roles)("%s cannot read the event platform tables", async (role) => {
  const { rows } = await db.query<{ readable: boolean }>(
    `
    select has_table_privilege($1, c.oid, 'SELECT') or has_any_column_privilege($1, c.oid, 'SELECT') as readable
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'app' and c.relkind = 'r'
  `,
    [role],
  );
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.every(({ readable }) => !readable)).toBe(true);
  await db.exec(`set role ${role}`);
  try {
    await expect(db.query("select * from app.events")).rejects.toMatchObject({ code: "42501" });
  } finally {
    await db.exec("reset role");
  }
});
