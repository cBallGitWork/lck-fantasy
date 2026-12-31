import { describe, expect, test } from "vitest";
import { api } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { BRO_SQUAD, fourTransfers, SQUAD_PRICE, T1_SQUAD, world as played } from "../gameweeks/pointsStore.fixture";
import { signedInAs } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { LCK } from "../world/season.fixture";
import { MS_PER_DAY } from "../../shared/time";
import { storeMarkets } from "../world/markets";

const { followedWeeks } = api.following.weeks;

/** Jun follows Minji (BRION's five, Clozer Captain) and has asked Dan (T1's); all have played since gameweek 1. */
async function world() {
  const w = await played();
  const jun = await w.entry("Jun", T1_SQUAD);
  const minji = await w.entry("Minji", BRO_SQUAD);
  const dan = await w.entry("Dan", T1_SQUAD);
  const follow = (follower: Id<"entries">, followed: Id<"entries">, accepted = true) =>
    w.t.run(async (ctx) => {
      const of = async (entry: Id<"entries">) => (await ctx.db.get(entry))!.manager;
      await ctx.db.insert("follows", { follower: await of(follower), followed: await of(followed), accepted });
    });
  await follow(jun, minji);
  await follow(jun, dan, false);
  const read = (who = "Jun", gameweek?: number) => signedInAs(w.t, who).query(followedWeeks, { ...LCK, gameweek });
  return { ...w, jun, minji, dan, follow, read };
}

describe("the weeks the feed is made from (spec/14, The feed)", () => {
  test("a followed manager's squad, Captain and names at the deadline; one only asked isn't there, nor yourself", async () => {
    const { minji, read } = await world();
    const week = (await read("Jun", 1))!;
    expect(week.managers).toHaveLength(1);
    expect(week.managers[0]).toMatchObject({ entry: minji, team: "Minji", armband: { captain: "Clozer" }, buff: null, buffName: null, hits: 0, transfers: [] });
    expect(week.managers[0]!.squad.starters).toHaveLength(7);
    expect(week.names).toContainEqual({ key: "player:Clozer", name: "Clozer" });
    expect(week.rules).toMatchObject({ captainMultiplier: LCK_2027.settings.carryMultiplier, hitPoints: LCK_2027.settings.transfers.hitPoints });
  });

  test("a player who has moved team since the squad was saved shows on his new one from that week (#1076)", async () => {
    const { t, season, read } = await world();
    await patchGameweek(t, season, 2, { deadline: Date.now() - MS_PER_DAY });
    await t.run(async (ctx) => {
      await ctx.db.insert("prices", { season, fromGameweek: 2, team: "T1", role: "mid", handle: "Clozer", won: SQUAD_PRICE, setBy: "admin" });
      await storeMarkets(ctx, season);
    });
    const teamIn = async (gameweek: number) => (await read("Jun", gameweek))!.managers[0]!.squad.starters.find(({ slot }) => slot === "mid")!.pick;
    expect([await teamIn(1), await teamIn(2)]).toMatchObject([{ id: "Clozer", teamId: "BRO" }, { id: "Clozer", teamId: "T1" }]);
  });

  test("it is one-way: Minji sees nobody", async () => {
    const { read } = await world();
    expect((await read("Minji", 1))!.managers).toEqual([]);
  });

  test("his transfers in the order made, the hits they cost and his buff by name; players sold are named too", async () => {
    const { t, minji, read } = await world();
    await patchGameweek(t, (await t.run((ctx) => ctx.db.get(minji)))!.season, 2, { deadline: Date.now() - MS_PER_DAY });
    await fourTransfers(t, minji, 2);
    await t.run((ctx) => ctx.db.insert("buffPlays", { entry: minji, gameweek: 1, buff: "Double Captain" }));
    const [week] = (await read("Jun", 2))!.managers;
    expect(week!.transfers.map((one) => [one.out.id, one.in.id])).toEqual([["Rich", "Zeus"], ["Sponge", "Guwon"], ["Morgan", "Doran"], ["HamBak", "Oner"]]);
    // Three free in gameweek 2, so the fourth costs one hit.
    expect(week!.hits).toBe(1);
    expect((await read("Jun", 2))!.names.map(({ key }) => key)).toContain("player:Zeus");
    expect((await read("Jun", 1))!.managers[0]).toMatchObject({ buffName: "Double Captain", buff: { effect: "doubleCaptain", multiplier: 2 } });
  });

  test("nobody's week shows before its deadline: a gameweek still to come is null, and the latest is the last one past", async () => {
    const { t, season, read } = await world();
    const later = { deadline: Date.now() + MS_PER_DAY };
    await patchGameweek(t, season, 2, later);
    expect(await read("Jun", 2)).toBeNull();
    expect(await read()).toMatchObject({ gameweek: 1, latest: 1 });
    await patchGameweek(t, season, 1, later);
    expect(await read()).toBeNull();
  });

  test("one who joins later isn't in the weeks before; a visitor with no team has none", async () => {
    const { t, jun, entry, follow, read } = await world();
    const late = await entry("Late", BRO_SQUAD, 2);
    await follow(jun, late);
    expect((await read("Jun", 1))!.managers.map((one) => one.team)).toEqual(["Minji"]);
    expect(await read("nobody", 1)).toBeNull();
    expect(await t.query(followedWeeks, { ...LCK, gameweek: 1 })).toBeNull();
  });
});
