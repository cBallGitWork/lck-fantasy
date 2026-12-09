// Tests' admin (convex/admin/access.ts): a signed-in account the deployment's setting names. Its name's
// two dots keep it out of the deployment.
import type { convexTest } from "convex-test";
import { vi } from "vitest";
import { signedInAs } from "../test.setup";
import { ADMINS_SETTING } from "./access";

/** The admin's account id. */
export const ADMIN = "admin-account";

/** `t` signed in as the admin, with the deployment naming the admin. */
export function asAdmin(t: ReturnType<typeof convexTest>) {
  vi.stubEnv(ADMINS_SETTING, ADMIN);
  return signedInAs(t, ADMIN);
}
