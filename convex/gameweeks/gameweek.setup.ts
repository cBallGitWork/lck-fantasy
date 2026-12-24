// One stored gameweek changed, for any test's world. Its name's two dots keep it out of the deployment.
import type { TestConvex } from "convex-test";
import type { WithoutSystemFields } from "convex/server";
import type { Doc, Id } from "../_generated/dataModel";
import type schema from "../schema";
import { gameweekOf } from "./gameweek";

/** `season`'s gameweek `number` patched to `fields`; one that isn't stored throws. */
export const patchGameweek = (t: TestConvex<typeof schema>, season: Id<"seasons">, number: number, fields: Partial<WithoutSystemFields<Doc<"gameweeks">>>) =>
  t.run(async (ctx) => ctx.db.patch((await gameweekOf(ctx, season, number))._id, fields));
