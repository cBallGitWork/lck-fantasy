// Tests' write limits (convex/signIn/writeLimits.ts): one kind's limit set on every stored season, as
// Craig would tune it in its data. Its name's two dots keep it out of the deployment.
import type { convexTest } from "convex-test";
import type { WriteKind, WriteLimit } from "./writeLimits";

export const setWriteLimit = (t: ReturnType<typeof convexTest>, kind: WriteKind, limit: WriteLimit) =>
  t.run(async (ctx) => {
    for (const { _id, settings } of await ctx.db.query("seasons").collect()) {
      await ctx.db.patch(_id, { settings: { ...settings, writeLimits: { ...settings.writeLimits, [kind]: limit } } });
    }
  });
