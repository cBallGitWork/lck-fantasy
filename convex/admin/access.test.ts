import { convexTest } from "convex-test";
import { afterEach, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import schema from "../schema";
import { modules, signedInAs } from "../test.setup";
import { ADMIN, asAdmin } from "./access.setup";

afterEach(() => vi.unstubAllEnvs());

test("only an account the deployment names is told it is an admin", async () => {
  const t = convexTest(schema, modules);
  expect(await signedInAs(t, ADMIN).query(api.admin.access.amAdmin, {})).toBe(false);
  expect(await asAdmin(t).query(api.admin.access.amAdmin, {})).toBe(true);
  expect(await signedInAs(t, "manager").query(api.admin.access.amAdmin, {})).toBe(false);
  expect(await t.query(api.admin.access.amAdmin, {})).toBe(false);
});
