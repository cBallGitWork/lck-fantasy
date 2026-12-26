// Limitless (spec/06; #753): a squad for one week with no budget and no team cap, the saved squad back at the
// next deadline, and nothing of it in the market or the tie-break.
import { describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import { refusal } from "../refusal.setup";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { MS_PER_DAY } from "../../shared/time";
import { SQUAD, clear, clozer, delight, diable, faker, hype, kellin, kingen, kt, oner, player, ruler, scout, zeus } from "../signIn/store.setup";
import { withLimitless } from "../world/season.fixture";
import type { SeasonFile } from "../world/season";
import { LCK_2026_SIM } from "../world/simSeason";
import { allPicks, pickKey, type Pick, type Squad } from "./squad";
import { m } from "./squads.fixture";
import { season, weekTransfers, won, world as weekWorld } from "./weekStore.setup";

const doran = player("Doran", "T1", "top");
const peyz = player("Peyz", "T1", "bot");
const keria = player("Keria", "T1", "support");
const t1Coach = player("T1", "T1", "coach");
/** Five T1 starters and their coach, from SQUAD's Oner and Faker: over the team cap and the budget. */
const ALL_T1: [Pick, Pick][] = [[zeus, doran], [ruler, peyz], [delight, keria], [kt, t1Coach]];

/** The weekly world with Limitless among its buffs. */
const world = (data: SeasonFile = season([1, 1, 1, 1])) => weekWorld(withLimitless(data));
type World = Awaited<ReturnType<typeof world>>;

const freeIn = ({ t, entry }: World, gameweek: number) => t.run(async (ctx) => weekTransfers(ctx, (await ctx.db.get(entry))!, gameweek));
/** The week as the pages read it, with no time in it. */
const shown = async ({ myWeek }: World) => {
  const { squad, armband, bank, buff, rules, transfers } = (await myWeek())!;
  return { squad, armband, bank, buff, rules, unlimited: transfers.unlimited, hits: transfers.hits };
};
/** A gameweek's owners and net transfers, as its price move reads them. */
const demand = async ({ t, seasonId }: World, gameweek: number) => {
  const page = await t.query(internal.squads.priceMoveStore.demandPage, { season: seasonId, gameweek, paginationOpts: { cursor: null, numItems: 10 } });
  return new Map(page.picks.map(({ key, owners, netTransfers }) => [key, { owners, netTransfers }]));
};
/** The manager's row for a gameweek once its points are stored. */
const storedRow = async ({ t, seasonId, entry }: World, gameweek: number) => {
  await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season: seasonId, gameweek, cursor: null });
  return t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek)).unique());
};

describe("the week's squad", () => {
  test("five T1 starters and their coach over budget is fine, at no cost, the bank untouched", async () => {
    const w = await world();
    await w.pass(1);
    expect(await refusal(w.confirm(2, ...ALL_T1))).toMatchObject({ rule: "transfers", problems: [{ rule: "overTeamCap", teamId: "T1" }] });
    await w.buff(2, "Limitless");
    expect(await w.confirm(2, ...ALL_T1)).toMatchObject({ bank: m(6), hits: 0, hit: 0 });
    const week = await shown(w);
    expect(allPicks(week.squad).filter((pick) => pick.teamId === "T1")).toHaveLength(6);
    expect(week).toMatchObject({ bank: m(6), buff: "Limitless", unlimited: true, hits: 0, rules: { raise: null, squad: { teamCap: null } } });
    expect((await w.myWeek())!.transfers.confirms).toMatchObject([{ confirm: 1, limitless: true }]);
    expect((await w.myWeek())!.carriesInto).toBe(3);
  });

  test("roles hold: a mid in the top slot is refused, and so is a squad with no top", async () => {
    const w = await world();
    await w.pass(1);
    await w.buff(2, "Limitless");
    const midOnTop: Squad = { ...SQUAD, starters: SQUAD.starters.map((s) => (s.slot === "top" ? { ...s, pick: clozer } : s.slot === "flex" ? { ...s, pick: zeus } : s)) };
    expect(await refusal(w.lineup(2, midOnTop, "Faker"))).toMatchObject({ rule: "lineup", problems: [{ rule: "wrongRole", slot: "top" }] });
    expect(await refusal(w.confirm(2, [zeus, scout], [clear, player("Chovy", "GEN", "mid")]))).toMatchObject({ rule: "transfers", problems: [{ rule: "roleShort", role: "top" }] });
  });

  test("it can't be cancelled, nor another buff played, but its own transfers can be undone", async () => {
    const w = await world();
    await w.pass(1);
    await w.buff(2, "Limitless");
    await w.confirm(2, ...ALL_T1);
    expect(await refusal(w.buff(2, null))).toEqual({ rule: "buffStays", buff: "Limitless" });
    expect(await refusal(w.buff(2, "Double Captain"))).toMatchObject({ rule: "buff", problems: [{ rule: "oneBuffPerGameweek", playedBuffId: "Limitless" }] });
    expect(await w.undo(2, 1)).toMatchObject({ bank: m(6), hits: 0 });
    expect(await shown(w)).toMatchObject({ squad: SQUAD, buff: "Limitless", bank: m(6) });
    // A page opened before it was played sends no buff: its Captain is saved for the week and Limitless stays.
    await w.saveTeam(2, { squad: SQUAD, captain: "Zeus", buff: null });
    expect(await shown(w)).toMatchObject({ buff: "Limitless", armband: { captain: "Zeus" } });
  });

  test("refused in a week already unlimited: the split's first", async () => {
    const w = await world();
    expect(await refusal(w.buff(1, "Limitless"))).toEqual({ rule: "buff", problems: [{ rule: "alreadyUnlimited" }] });
  });
});

describe("the next deadline", () => {
  test("the squad saved before it is back, with its bank, buying prices and Captain, and stays back", async () => {
    const w = await world();
    await w.pass(1);
    const before = await w.read(2);
    await w.buff(2, "Limitless");
    await w.confirm(2, ...ALL_T1);
    const { squad } = (await w.read(2))!;
    await w.lineup(2, squad, "Doran");
    await w.pass(2);
    expect((await w.read(2))!.armband).toEqual({ captain: "Doran" });
    expect(await w.read(3)).toEqual(before);
    expect(await shown(w)).toMatchObject({ squad: SQUAD, armband: { captain: "Faker" }, bank: m(6), buff: null, unlimited: false, rules: { raise: 0 } });
    // The restored squad trades as any does, on the bank it had.
    await w.confirm(3, [clozer, scout]);
    expect(await w.bank()).toBe(m(6) + won("Clozer") - won("Scout"));
    await w.pass(3);
    expect(allPicks((await w.read(4))!.squad)).toContainEqual(scout);
  });

  test("a −6 taken before it stays and that transfer can't be undone: he is in the squad that comes back", async () => {
    const w = await world();
    await w.pass(1);
    await w.confirm(2, [clear, kingen], [hype, diable], [delight, kellin], [clozer, scout]);
    const [saved, bank] = [await w.read(2), await w.bank()];
    await w.buff(2, "Limitless");
    expect(await shown(w)).toMatchObject({ hits: 1, unlimited: true });
    expect(await refusal(w.undo(2, 1))).toEqual({ rule: "beforeLimitless" });
    await w.confirm(2, [zeus, doran], [scout, clozer]);
    expect(await freeIn(w, 2)).toMatchObject({ hits: 1, hit: 6 });
    await w.undo(2, 2);
    expect(await refusal(w.undo(2, 1))).toEqual({ rule: "beforeLimitless" });
    await w.pass(2);
    expect(await w.read(3)).toEqual(saved);
    expect(await w.bank()).toBe(bank);
  });

  test("free transfers bank as in any week: 2 going in, 3 after", async () => {
    const w = await world();
    await w.pass(1);
    await w.confirm(2, [clear, kingen], [hype, diable]);
    await w.pass(2);
    expect((await freeIn(w, 3)).free).toBe(2);
    await w.buff(3, "Limitless");
    await w.confirm(3, ...ALL_T1);
    expect((await freeIn(w, 4)).free).toBe(3);
  });

  test("a restored player who has moved team comes back on his new one", async () => {
    const w = await world();
    await w.pass(1);
    await w.buff(2, "Limitless");
    await w.confirm(2, ...ALL_T1);
    await w.price({ ...clozer, teamId: "DK" }, 3, won("Clozer"));
    await w.pass(2);
    expect(allPicks((await shown(w)).squad)).toContainEqual({ ...clozer, teamId: "DK" });
  });

  test("played in a split's last week, nothing of it reaches the next split, which starts on an empty pitch", async () => {
    const w = await world(season([1, 1, 2]));
    await w.pass(1);
    await w.buff(2, "Limitless");
    await w.confirm(2, ...ALL_T1);
    await w.pass(2);
    expect(await w.read(3)).toBeNull();
    expect(await w.myWeek()).toMatchObject({ gameweek: 3, startsAnew: true, squad: SQUAD });
    // Its window open: transfers reopen two weeks before the split's first deadline.
    await w.t.run(async (ctx) => {
      const opens = (await ctx.db.query("gameweeks").collect()).find((one) => one.number === 3)!;
      await ctx.db.patch(opens._id, { deadline: Date.now() + MS_PER_DAY });
    });
    await w.saveSplitTeam(3, SQUAD);
    expect(await w.read(3)).toMatchObject({ squad: SQUAD });
    // Split 1's bank at that deadline is still the saved squad's, in what the tie-break reads.
    expect((await storedRow(w, 2))!.teamValue).toBe(allPicks(SQUAD).reduce((all, pick) => all + priceNow(pick), 0) + m(6));
  });

  test("played in a knockout week, the cap is the week's own again after", async () => {
    const roadToMsi = LCK_2026_SIM.stages!.find((stage) => stage.name === "Road to MSI")!;
    const data = season([1, 1, 1]);
    const w = await world({ ...data, stages: [roadToMsi], gameweeks: data.gameweeks.map((one) => (one.number === 2 ? { ...one, stage: roadToMsi.name } : one)) });
    await w.pass(1);
    await w.buff(2, "Limitless");
    await w.confirm(2, ...ALL_T1);
    await w.pass(2);
    expect(await shown(w)).toMatchObject({ squad: SQUAD, rules: { squad: { teamCap: data.settings.squad.teamCap } } });
    expect(await refusal(w.confirm(3, [zeus, doran]))).toMatchObject({ rule: "transfers", problems: [{ rule: "overTeamCap", teamId: "T1" }] });
  });
});

/** A made-up first price: a coach's is his team's. */
const priceNow = (pick: Pick) => (pick.role === "coach" ? coachPrice : won(pick.id));
const coachPrice = season().prices[0]!.picks.find((one) => one.team === kt.teamId && one.role === "coach")!.won;

describe("invisible to the market and the tie-break (spec/02; spec/08)", () => {
  test("ownership and transfers read the saved squad, that week and the one after; one made before it counts", async () => {
    const w = await world();
    await w.pass(1);
    await w.confirm(2, [clozer, scout]);
    await w.buff(2, "Limitless");
    await w.confirm(2, ...ALL_T1);
    await w.pass(2);
    const week2 = await demand(w, 2);
    expect(week2.get(pickKey(doran))).toBeUndefined();
    expect(week2.get(pickKey(zeus))).toEqual({ owners: 1, netTransfers: 0 });
    expect(week2.get(pickKey(scout))).toEqual({ owners: 1, netTransfers: 1 });
    expect(week2.get(pickKey(clozer))).toEqual({ owners: 0, netTransfers: -1 });
    await w.pass(3);
    expect([...(await demand(w, 3)).values()].every((one) => one.netTransfers === 0)).toBe(true);
    // Stats' owned is the saved squad's too; who counts in the week's points is the week's.
    const { tally } = await w.t.query(internal.gameweeks.weekFigures.tallyPage, { season: w.seasonId, gameweek: 2, paginationOpts: { cursor: null, numItems: 10 } });
    const owned = new Map(tally.stats.map((one) => [one.key, one.owners]));
    expect([owned.get(pickKey(zeus)), owned.get(pickKey(doran)) ?? 0]).toEqual([1, 0]);
    const counting = tally.held.map((one) => one.key);
    expect(counting).toContain(pickKey(doran));
    expect(counting).toContain(pickKey(oner));
    expect(counting).not.toContain(pickKey(zeus));
  });

  test("the week's row: its −6 off the points, no transfers, and the saved squad's value with its bank", async () => {
    const w = await world();
    await w.pass(1);
    await w.confirm(2, [clear, kingen], [hype, diable], [delight, kellin], [clozer, scout]);
    const [saved, bank] = [(await w.read(2))!.squad, (await w.bank())!];
    await w.buff(2, "Limitless");
    await w.confirm(2, [zeus, doran], [ruler, peyz], [faker, clozer]);
    await w.pass(2);
    expect(await storedRow(w, 2)).toMatchObject({ points: -6, hitPoints: 6, transfers: 0, teamValue: allPicks(saved).reduce((all, pick) => all + priceNow(pick), 0) + bank });
  });
});
