import { expect, test, vi } from "vitest";
import { MS_PER_DAY } from "../../shared/time";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { season, weekTransfers, world } from "./weekStore.setup";

// spec/09-onboarding.md (Joining late): "After that first deadline they have 1 free transfer for the next gameweek, as FPL
// gives a late team" (Craig, 8 Dec 2026). Not the 2 a season's week 2 gives.
test("a manager who joins after week 1's deadline scores from week 2, then has 1 free transfer for week 3", async () => {
  const data = season([1, 1, 1, 1]);
  const late = { ...data, gameweeks: data.gameweeks.map((gw) => (gw.number === 1 ? { ...gw, deadline: new Date(Date.now() - MS_PER_DAY).toISOString() } : gw)) };
  const { t, entry, pass } = await world(late);
  expect(await t.run(async (ctx) => (await ctx.db.get(entry))!.firstGameweek)).toBe(2);
  await pass(2);
  expect(await t.run(async (ctx) => weekTransfers(ctx, (await ctx.db.get(entry))!, 3))).toEqual({ free: 1, hits: 0, hit: 0 });
});
