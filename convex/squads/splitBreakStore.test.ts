import { describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { refusal } from "../refusal.setup";
import { signedInAs } from "../test.setup";
import { LCK, MADE_UP_2027 } from "../world/season.fixture";
import { MS_PER_DAY } from "../../shared/time";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { ENTRIES_PER_PAGE } from "../gameweeks/pointsStore";
import { SQUAD, clozer, faker, kingen, player, scout, zeus } from "../signIn/store.setup";
import { allPicks, type Pick, type Squad } from "./squad";
import { fullStrengthLine, m } from "./squads.fixture";
import { season, won, world } from "./weekStore.setup";
import { storeMarkets } from "../world/markets";

const BUDGET = MADE_UP_2027.settings.budget!;
const bdd = player("Bdd", "KT", "mid");

/** Split 1 is gameweek 1, Split 2 the rest (gameweeks 2 and 3 by default); gameweek 1's deadline passed, so Split 2's window is open. */
async function split2(data = season([1, 2, 2])) {
  const one = await world(data);
  await one.pass(1);
  /** Passes Split 2's first deadline and runs its deadline job, as the cron does. */
  const deadline = async () => {
    await one.pass(2);
    await one.t.action(internal.squads.priceMoveStore.movePrices, { season: one.seasonId, gameweeks: [2] });
  };
  return { ...one, deadline };
}

/** SQUAD with `out` swapped for `pickIn` where he stood. */
const swapped = (out: string, pickIn: Pick): Squad => ({
  starters: SQUAD.starters.map((s) => (s.pick.id === out ? { ...s, pick: pickIn } : s)),
  bench: SQUAD.bench.map((p) => (p.id === out ? pickIn : p)),
});

describe("Split 2 starts on an empty pitch (spec/03, Between the splits; Craig, 10 Dec 2026)", () => {
  test("TR-103: the window opens with the full split budget: a new team's bank is the budget less its cost, not the old team repriced", async () => {
    const { saveSplitTeam, confirm, read, bank, price } = await split2();
    // Faker is ₩9m dearer in Split 2: the old team would be worth ₩103m and leave −₩3m.
    await price(faker, 2, won("Faker") + m(9));
    expect(await refusal(confirm(2, [clozer, scout]))).toEqual({ rule: "noTeamYet", gameweek: 2 });
    const team = swapped("Faker", bdd);
    expect(await saveSplitTeam(2, team)).toEqual({ bank: BUDGET - m(94) + won("Faker") - won("Bdd"), captain: "Ruler" });
    expect(await bank()).toBe(BUDGET - m(94) + won("Faker") - won("Bdd"));
    const week = (await read(2))!;
    expect(week.squad).toEqual(team);
    expect(week.buyPrices["player:Zeus"]).toBe(won("Zeus"));
    // Once saved, the split's first week trades as the season's first: transfers, free and unlimited.
    expect(await refusal(saveSplitTeam(2, team))).toEqual({ rule: "teamSaved", gameweek: 2 });
    expect(await confirm(2, [clozer, scout])).toMatchObject({ hit: 0 });
  });

  test("TR-849: a page saves it for whoever is signed in: signed out, or with no team this season, it is refused", async () => {
    const { t, saveSplitTeam, read } = await split2();
    const save = { ...LCK, gameweek: 2, squad: SQUAD };
    const { saveSplitTeam: call } = api.squads.splitBreakStore;
    expect(await refusal(t.mutation(call, save))).toEqual({ rule: "signedOut" });
    expect(await refusal(signedInAs(t, "stranger").mutation(call, save))).toEqual({ rule: "noEntry" });
    expect(await read(2)).toBeNull();
    await saveSplitTeam(2, SQUAD);
    expect((await read(2))!.squad).toEqual(SQUAD);
  });

  test("TR-436: a Split 1 player picked again is bought at Split 2's price, so his Split 1 rise isn't halved again (spec/02, Selling)", async () => {
    const { saveSplitTeam, deadline, read, price } = await split2();
    await price(zeus, 2, won("Zeus") + m(1));
    await saveSplitTeam(2, SQUAD);
    await deadline();
    expect((await read(1))!.buyPrices["player:Zeus"]).not.toBe(won("Zeus") + m(1));
    expect((await read(2))!.buyPrices["player:Zeus"]).toBe(won("Zeus") + m(1));
  });

  test("a new team is held to the split's budget and the squad's rules", async () => {
    const { saveSplitTeam, price } = await split2();
    await price(faker, 2, won("Faker") + m(9));
    expect(await refusal(saveSplitTeam(2, SQUAD))).toEqual({ rule: "overBudget", bank: -m(3) });
    const thirdHle = swapped("Clozer", player("Zeka", "HLE", "mid"));
    expect(await refusal(saveSplitTeam(2, thirdHle))).toMatchObject({ rule: "squad", problems: [{ rule: "overTeamCap", teamId: "HLE" }] });
  });

  test("a new team's picks are the market's: one sent as another team's, or with no price, is refused (spec/01, spec/03)", async () => {
    const { saveSplitTeam } = await split2();
    // Faker sent as Gen.G's would slip past the cap of 2 from T1.
    expect(await refusal(saveSplitTeam(2, swapped("Faker", player("Faker", "GEN", "mid"))))).toEqual({ rule: "offRoster", pickId: "Faker" });
    expect(await refusal(saveSplitTeam(2, swapped("Faker", player("Nobody", "NS", "mid"))))).toEqual({ rule: "unpriced", pickId: "Nobody" });
  });

  test("a Split 1 player Split 2 doesn't price has left: off the list and refused, while Split 1's team holding him still reads (spec/02, Price moves; #1051)", async () => {
    const { t, seasonId, saveSplitTeam, myWeek, read, pass } = await split2(season([1, 2, 2, 2]));
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("prices").collect()) if (row.handle === "Faker" && row.fromGameweek === 2) await ctx.db.delete(row._id);
      await ctx.db.patch(seasonId, { priceLines: [fullStrengthLine(2)] });
      await storeMarkets(ctx, seasonId);
    });
    // The break, before the window opens: the Split 1 team, Faker in it, reads without an error.
    await patchGameweek(t, seasonId, 2, { deadline: Date.now() + 20 * MS_PER_DAY });
    expect(await myWeek()).not.toBeNull();
    const listed = (await t.query(api.signIn.frontDoor.frontDoor, LCK))!.picks.map((pick) => pick.id);
    expect(listed).toContain("Zeus");
    expect(listed).not.toContain("Faker");

    await patchGameweek(t, seasonId, 2, { deadline: Date.now() + 7 * MS_PER_DAY });
    // Only Split 2's prices count, so he isn't on sale (#1237).
    expect(await refusal(saveSplitTeam(2, SQUAD))).toEqual({ rule: "unpriced", pickId: "Faker" });
    await saveSplitTeam(2, swapped("Faker", bdd));
    expect((await read(1))!.squad).toEqual(SQUAD);
    // Gone, his price no longer moves.
    await pass(3);
    const { moves } = (await t.query(internal.squads.priceMoveStore.moveNeeds, { season: seasonId, gameweek: 3 }))!;
    expect(moves!.keys).toContain("player:Zeus");
    expect(moves!.keys).not.toContain("player:Faker");
  });

  test("Split 1's first week is no new start: its team is changed by transfers", async () => {
    const { saveSplitTeam } = await world(season([1, 2, 2]));
    expect(await refusal(saveSplitTeam(1, SQUAD))).toEqual({ rule: "teamSaved", gameweek: 1 });
  });

  test("TR-096: between the splits the window is locked until it opens, for a new team and the old alike (spec/03)", async () => {
    const { t, seasonId, saveSplitTeam, confirm } = await split2();
    // Gameweek 2 opens Split 2, 20 days off: its window opens 14 days before, in 6 days.
    const deadline = Date.now() + 20 * MS_PER_DAY;
    await patchGameweek(t, seasonId, 2, { deadline });
    const locked = { rule: "transfersLocked", opensAt: deadline - 14 * MS_PER_DAY };
    expect(await refusal(saveSplitTeam(2, SQUAD))).toEqual(locked);
    expect(await refusal(confirm(2, [clozer, scout]))).toEqual(locked);
  });

  test("after a closed test, a tester picks for the next split only once launch opens sign-up (spec/10, The road to launch; #1303)", async () => {
    const data = season([1, 2, 2]);
    const { t, seasonId, saveSplitTeam, myWeek } = await split2({ ...data, splits: [{ ...data.splits[0]!, closedTest: true }, data.splits[1]!] });
    // Split 2's first deadline is 21 days off; its weeks are stored while the test's sign-up is still shut.
    const deadline = Date.now() + 21 * MS_PER_DAY;
    await patchGameweek(t, seasonId, 2, { deadline });
    const signUp = (signUpOpen: boolean) => t.run(async (ctx) => ctx.db.patch(seasonId, { settings: { ...(await ctx.db.get(seasonId))!.settings, signUpOpen } }));
    await signUp(false);
    const opensAt = deadline - 14 * MS_PER_DAY;
    expect(await refusal(saveSplitTeam(2, SQUAD))).toEqual({ rule: "transfersLocked", opensAt });
    // Pick Team keeps his locked nine, shut, rather than sending him to Pick your squad.
    expect(await myWeek()).toMatchObject({ gameweek: 2, startsAnew: true, squad: SQUAD, transfers: { opensAt, opensSplit: true } });

    await signUp(true);
    expect(await myWeek()).toMatchObject({ gameweek: 2, transfers: { opensAt: null } });
    expect(await saveSplitTeam(2, SQUAD)).toMatchObject({ bank: BUDGET - m(94) });
  });
});

describe("a manager with no Split 2 team at its first deadline (spec/03; Craig, 24 Dec 2026)", () => {
  /** Stores gameweek `gameweek`'s points and reads the manager's row. */
  const scored = async ({ t, entry, seasonId }: Awaited<ReturnType<typeof split2>>, gameweek: number) => {
    await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season: seasonId, gameweek, cursor: null });
    return t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek)).unique());
  };

  test("TR-432: the Split 1 team is wiped, not kept: no squad stands and the week scores zero", async () => {
    const one = await split2();
    await one.deadline();
    expect(await one.read(1)).not.toBeNull();
    expect(await one.read(2)).toBeNull();
    expect(await scored(one, 2)).toMatchObject({ points: 0, hitPoints: 0, transfers: 0, captainPoints: 0, teamValue: 0 });
    // Points has the week with nobody in it, and Split 1's still.
    const points = (gameweek: number) => one.me.query(api.gameweeks.myPoints.myWeekPoints, { ...LCK, gameweek });
    expect(await points(2)).toMatchObject({ weeks: { first: 1, latest: 2 }, week: { gameweek: 2, split: 2, squad: { starters: [], bench: [] }, buff: null, hits: 0, names: [] } });
    expect(await points(1)).toMatchObject({ week: { gameweek: 1 } });
  });

  test("TR-845: he picks for the split's second week, unlimited and free, and scores from then", async () => {
    const one = await split2(season([1, 2, 2, 2]));
    await one.deadline();
    expect(await one.myWeek()).toMatchObject({ gameweek: 3, startsAnew: true, transfers: { opensSplit: false, unlimited: true, hit: 0 } });
    expect(await refusal(one.confirm(3, [clozer, scout]))).toEqual({ rule: "noTeamYet", gameweek: 3 });
    await one.saveSplitTeam(3, SQUAD);
    expect(await one.bank()).toBe(BUDGET - m(94));
    // Two more changes before his first deadline cost nothing, and he has the split's 3 free after it.
    expect(await one.confirm(3, [clozer, scout], [zeus, kingen])).toMatchObject({ hits: 0, hit: 0 });
    expect(await one.myWeek()).toMatchObject({ gameweek: 3, startsAnew: false, transfers: { unlimited: true } });
    await one.pass(3);
    expect(await one.read(3)).not.toBeNull();
    expect(await scored(one, 3)).toMatchObject({ transfers: 0 });
    expect(await one.myWeek()).toMatchObject({ gameweek: 4, startsAnew: false, transfers: { unlimited: false, freeLeft: 3 } });
  });

  test("TR-846: missing the second week too is another zero, and the third is still his to pick for", async () => {
    const one = await split2(season([1, 2, 2, 2]));
    await one.deadline();
    await one.pass(3);
    expect(await scored(one, 3)).toMatchObject({ points: 0, teamValue: 0 });
    await one.saveSplitTeam(4, SQUAD);
    expect((await one.read(4))!.squad).toEqual(SQUAD);
  });

  test("TR-847: Split 1's last week still reads its own bank once a later team is saved", async () => {
    const one = await split2(season([1, 2, 2, 2]));
    const before = await scored(one, 1);
    await one.deadline();
    await one.saveSplitTeam(3, swapped("Clear", kingen));
    expect(await scored(one, 1)).toMatchObject({ teamValue: before!.teamValue });
  });

  test("TR-848: a late team counts as owners at its first price move, never as bought (spec/02)", async () => {
    const { t, seasonId, saveSplitTeam, deadline, pass } = await split2(season([1, 2, 2, 2]));
    await deadline();
    await saveSplitTeam(3, SQUAD);
    await pass(3);
    const { managers, picks } = await t.query(internal.squads.priceDemand.demandPage, { season: seasonId, gameweek: 3, paginationOpts: { cursor: null, numItems: ENTRIES_PER_PAGE } });
    expect(managers).toBe(1);
    expect(picks).toHaveLength(allPicks(SQUAD).length);
    expect(picks.every((pick) => pick.owners === 1 && pick.netTransfers === 0)).toBe(true);
  });

  test("TR-438: a team saved for Split 2 stands through its deadline", async () => {
    const { saveSplitTeam, read, bank, deadline } = await split2();
    const team = swapped("Clear", kingen);
    await saveSplitTeam(2, team);
    const saved = await bank();
    await deadline();
    expect((await read(2))!.squad).toEqual(team);
    expect((await read(3))!.squad).toEqual(team);
    expect(await bank()).toBe(saved);
  });
});
