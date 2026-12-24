// Who may use the admin section (spec/11, Live: an admin-only page; spec/15): a signed-in account
// named in a setting on the Convex deployment (#617). No password: an admin signs in with Google or
// Discord like any manager.
import { query, type QueryCtx } from "../_generated/server";
import { refuse } from "../refusal";
import { requireSignedIn, signedInAccount } from "../signIn/store";

/** The deployment setting naming the admins: Convex Auth account ids, comma separated. */
export const ADMINS_SETTING = "ADMIN_ACCOUNTS";

/** Why an admin call was refused, for the page to say: `notAdmin` carries the account, so its owner can
 *  add it to the setting. */
export type AdminRefusal = { rule: "signedOut" } | { rule: "noAdminsSet" } | { rule: "notAdmin"; account: string };

/** The accounts the deployment names as admins. */
const adminAccounts = (): string[] =>
  (process.env[ADMINS_SETTING] ?? "")
    .split(",")
    .map((one) => one.trim())
    .filter((one) => one !== "");

/** Whether the signed-in account is an admin, for the top bar's Admin link; false for a visitor. The section's own calls
 *  each check with `requireAdmin`. */
export const amAdmin = query({
  args: {},
  handler: async (ctx): Promise<boolean> => {
    const account = await signedInAccount(ctx);
    return account !== null && adminAccounts().includes(account);
  },
});

/** The signed-in admin's account; refused when nobody is signed in, the deployment names no admin, or
 *  the account isn't one it names. */
export async function requireAdmin(ctx: QueryCtx): Promise<string> {
  const account = await requireSignedIn(ctx);
  const admins = adminAccounts();
  if (admins.length === 0) throw refuse<AdminRefusal>({ rule: "noAdminsSet" });
  if (!admins.includes(account)) throw refuse<AdminRefusal>({ rule: "notAdmin", account });
  return account;
}
