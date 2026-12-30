// The weekly calls the pages make (weekStore.ts, #814): a manager reads his own open week and saves it.
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { SIM_SETTING } from "../admin/clock";
import { onlyStagesStored, patchGameweek } from "../gameweeks/gameweek.setup";
import { refusal } from "../refusal.setup";
import { autoFill } from "../signIn/autoFill";
import { MS_PER_DAY, MS_PER_MINUTE } from "../../shared/time";
import { LCK_2026_SIM } from "../world/simSeason";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { SQUAD, clear, clozer, delight, diable, faker, hype, kellin, kingen, scout, world as signUpWorld } from "../signIn/store.setup";
import { LCK, withBenchBoost } from "../world/season.fixture";
import { pickKey, type Squad } from "./squad";
import { m } from "./squads.fixture";
import { season, week, won, world } from "./weekStore.setup";

afterEach(() => vi.unstubAllEnvs());

/** SQUAD with Clozer at mid and Faker in the flex. */
const SWAPPED: Squad = {
  ...SQUAD,
  starters: SQUAD.starters.map((s) => (s.slot === "mid" ? { ...s, pick: clozer } : s.slot === "flex" ? { ...s, pick: faker } : s)),
};

describe("a manager's own week (spec/12, Pick Team and Transfers)", () => {
  test("a new team: its nine, Captain, bank and unlimited transfers before its first deadline", async () => {
    const { myWeek } = await world();
    const mine = (await myWeek())!;
    expect(mine).toMatchObject({
      simNow: null, teamName: "Baron Steal FC", gameweek: 1, startsAnew: false, squad: SQUAD, armband: { captain: "Faker" }, buff: null, bank: m(6),
      transfers: { opensAt: null, unlimited: true, hits: 0, hit: 0, confirms: [] },
    });
    // The fixture reads the clock once a gameweek, so its deadlines are a week and a few ms apart.
    expect(Math.round((mine.nextDeadline! - mine.deadline) / MS_PER_DAY)).toBe(7);
    expect(mine.buffs.map((buff) => [buff.name, buff.problems])).toEqual([["Double Captain", []], ["Remake", [{ rule: "alreadyUnlimited" }]]]);
  });

  test("confirms come back in order with what each cost, the free ones left never below none, and undo takes the last away", async () => {
    const { myWeek, confirm, undo, pass } = await world();
    await pass(1);
    expect((await myWeek())!.transfers).toMatchObject({ unlimited: false, freeLeft: 3, hitPoints: 6 });
    await confirm(2, [clear, kingen]);
    expect((await myWeek())!.transfers).toMatchObject({ freeLeft: 2, hits: 0 });
    await confirm(2, [hype, diable], [delight, kellin], [clozer, scout]);
    const after = (await myWeek())!;
    expect(after.transfers).toMatchObject({ freeLeft: 0, hits: 1, hit: 6 });
    expect(after.transfers.confirms.map((one) => [one.confirm, one.transfers.map((t) => [t.out.id, t.in.id])])).toEqual([
      [1, [["Clear", "Kingen"]]],
      [2, [["Hype", "Diable"], ["Delight", "Kellin"], ["Clozer", "Scout"]]],
    ]);
    expect(after.transfers.confirms[0]!.transfers[0]).toMatchObject({ outPrice: won("Clear"), inPrice: won("Kingen") });
    await undo(2, 2);
    expect((await myWeek())!.transfers).toMatchObject({ freeLeft: 2, hit: 0, confirms: [{ confirm: 1 }] });
  });

  test("Remake after a −6: the week is unlimited at no cost, the free transfers kept, and an Undo leaves it on (spec/06; approved/transfers/)", async () => {
    const { t, me, myWeek, confirm, buff, undo, pass } = await world();
    await pass(1);
    await confirm(2, [clear, kingen], [hype, diable], [delight, kellin], [clozer, scout]);
    expect((await myWeek())!.transfers).toMatchObject({ unlimited: false, freeLeft: 0, hit: 6 });
    await buff(2, "Remake");
    const remade = (await myWeek())!;
    expect(remade).toMatchObject({ buff: "Remake", transfers: { unlimited: true, freeLeft: 3, hits: 0, hit: 0 } });
    expect(remade.buffs.map((one) => one.problems.map((problem) => problem.rule))).toEqual([["oneBuffPerGameweek"], ["oneBuffPerGameweek", "noneLeftThisSplit"]]);
    // More transfers cost nothing either.
    expect(await confirm(2, [scout, clozer])).toMatchObject({ hits: 0, hit: 0 });
    expect(await undo(2, 2)).toMatchObject({ hits: 0, hit: 0 });
    expect((await myWeek())!.buff).toBe("Remake");
    // Neither a cancel nor another buff in Pick Team's Save takes it off.
    expect(await refusal(buff(2, null))).toEqual({ rule: "buffStays", buff: "Remake" });
    const mine = (await myWeek())!;
    const saved = { ...LCK, gameweek: 2, squad: mine.squad, captain: mine.armband.captain };
    expect(await refusal(me.mutation(week.saveTeam, { ...saved, buff: "Double Captain" }))).toEqual({ rule: "buffStays", buff: "Remake" });
    // A page opened before Remake sends no buff: its Captain is saved and Remake stays.
    const other = mine.squad.starters.find(({ pick }) => pick.role !== "coach" && pick.id !== mine.armband.captain)!.pick.id;
    await me.mutation(week.saveTeam, { ...saved, captain: other, buff: null });
    expect(await myWeek()).toMatchObject({ buff: "Remake", armband: { captain: other } });
    await me.mutation(week.saveTeam, { ...saved, buff: "Remake" });
    expect(await myWeek()).toMatchObject({ buff: "Remake", armband: { captain: mine.armband.captain } });
    // Signed out, nobody plays one.
    expect(await refusal(t.mutation(week.playBuff, { ...LCK, gameweek: 2, buff: "Remake" }))).toEqual({ rule: "signedOut" });
  });

  test("each of the nine carries what he sells for, half his rise kept, and what he cost (spec/02, Selling)", async () => {
    const { myWeek, pass, price } = await world();
    await pass(1);
    await price(faker, 2, won("Faker") + m(0.4));
    const { sells } = (await myWeek())!;
    expect(sells).toHaveLength(9);
    expect(sells.find((pick) => pick.id === "Faker")).toEqual({ ...faker, won: won("Faker") + m(0.2), paid: won("Faker") });
  });

  test("while the week loads after a deadline it says when transfers open (spec/03)", async () => {
    const { myWeek, pass } = await world();
    await pass(1, MS_PER_MINUTE);
    const { gameweek, transfers } = (await myWeek())!;
    expect(gameweek).toBe(2);
    expect(transfers.opensAt).toBeGreaterThan(Date.now());
  });

  test("Split 2's first week says the squad is the split before's (spec/03, Between the splits)", async () => {
    const { myWeek, pass } = await world(season([1, 2, 2]));
    await pass(1);
    expect(await myWeek()).toMatchObject({ gameweek: 2, split: 2, startsAnew: true, transfers: { opensSplit: true } });
  });

  test("null with no team, and once every deadline has passed", async () => {
    const { t, myWeek, pass } = await world();
    expect(await t.withIdentity({ subject: "jun|session" }).query(week.myWeek, LCK)).toBeNull();
    expect(await t.withIdentity({ subject: "jun|session" }).query(week.myWeek, { ...LCK, year: 1999 })).toBeNull();
    await pass(3);
    expect(await myWeek()).toBeNull();
  });
});

describe("a split's last week, the next split's gameweeks not stored yet (spec/03, Between the splits)", () => {
  const LOCKED = { ...LCK, locked: true };

  test("is the locked team from its deadline until it is final, asked for by name", async () => {
    const { t, me, seasonId, myWeek, saveTeam, pass } = await world();
    await pass(2);
    await saveTeam(3, { squad: SWAPPED, captain: "Clozer", buff: null });
    // With a deadline to come, it is the open week either way.
    expect(await me.query(week.myWeek, LOCKED)).toEqual(await myWeek());
    await pass(3);
    expect(await myWeek()).toBeNull();
    expect(await me.query(week.myWeek, LOCKED)).toMatchObject({ gameweek: 3, squad: SWAPPED, armband: { captain: "Clozer" }, nextDeadline: null, startsAnew: false });
    await patchGameweek(t, seasonId, 3, { state: "live" });
    expect(await me.query(week.myWeek, LOCKED)).toMatchObject({ gameweek: 3, squad: SWAPPED });
    await patchGameweek(t, seasonId, 3, { state: "final" });
    // A stage of the split with no weeks stored yet, such as the play-offs, keeps it locked once final (#1198).
    expect(await me.query(week.myWeek, LOCKED)).toMatchObject({ gameweek: 3, squad: SWAPPED });
    await onlyStagesStored(t, seasonId);
    expect(await me.query(week.myWeek, LOCKED)).toBeNull();
  });

  test("is nobody's who saved no team that split: the split before's is wiped", async () => {
    const { me, pass } = await world(season([1, 2]));
    await pass(2);
    expect(await me.query(week.myWeek, LOCKED)).toBeNull();
  });
});

describe("Pick Team's Save (spec/12): the lineup, the Captain and the buff together", () => {
  test("a swap, a new Captain and a buff are all there when read back", async () => {
    const { myWeek, saveTeam } = await world();
    await saveTeam(1, { squad: SWAPPED, captain: "Clozer", secondCaptain: "Zeus", buff: "Double Captain" });
    expect(await myWeek()).toMatchObject({ squad: SWAPPED, armband: { captain: "Clozer", secondCaptain: "Zeus" }, buff: "Double Captain" });
  });

  test("one buff changed for another in a single Save, then taken off", async () => {
    // Double Captain is Pick Team's only buff now, so the kept Bench Boost stands in for a second.
    const { myWeek, saveTeam } = await world(withBenchBoost(season()));
    await saveTeam(1, { squad: SQUAD, captain: "Faker", secondCaptain: "Zeus", buff: "Double Captain" });
    await saveTeam(1, { squad: SQUAD, captain: "Faker", buff: "Bench Boost" });
    expect(await myWeek()).toMatchObject({ armband: { captain: "Faker" }, buff: "Bench Boost" });
    // Sent again unchanged, the buff isn't played twice.
    await saveTeam(1, { squad: SQUAD, captain: "Zeus", buff: "Bench Boost" });
    await saveTeam(1, { squad: SQUAD, captain: "Zeus", buff: null });
    expect(await myWeek()).toMatchObject({ armband: { captain: "Zeus" }, buff: null });
  });

  test("a lineup refused leaves the buff unplayed too, and a buff refused leaves the lineup", async () => {
    const { myWeek, saveTeam, pass } = await world();
    const before = await myWeek();
    expect(await refusal(saveTeam(1, { squad: SWAPPED, captain: "Clear", secondCaptain: "Zeus", buff: "Double Captain" }))).toMatchObject({ rule: "lineup" });
    expect(await myWeek()).toEqual(before);
    await saveTeam(1, { squad: SQUAD, captain: "Faker", secondCaptain: "Zeus", buff: "Double Captain" });
    await pass(1);
    expect(await refusal(saveTeam(2, { squad: SWAPPED, captain: "Faker", secondCaptain: "Zeus", buff: "Double Captain" }))).toMatchObject({ rule: "buff" });
    expect(await myWeek()).toMatchObject({ gameweek: 2, squad: SQUAD, buff: null });
  });

  test("a buff played earlier in the split says the gameweek, not one played this week", async () => {
    const { myWeek, saveTeam, pass } = await world();
    await saveTeam(1, { squad: SQUAD, captain: "Zeus", secondCaptain: "Faker", buff: "Double Captain" });
    const playedIn = async () => (await myWeek())!.buffs.map((buff) => [buff.name, buff.playedIn]);
    expect(await playedIn()).toEqual([["Double Captain", null], ["Remake", null]]);
    await pass(1);
    expect(await playedIn()).toEqual([["Double Captain", 1], ["Remake", null]]);
  });

  test("a Save after the deadline is refused", async () => {
    const { saveTeam, pass } = await world();
    await pass(1);
    expect(await refusal(saveTeam(1, { squad: SWAPPED, captain: "Faker", buff: null }))).toEqual({ rule: "deadlinePassed", gameweek: 1 });
  });
});

describe("only the signed-in manager's own week (SQ-809, spec/09)", () => {
  const args = { ...LCK, gameweek: 1 };
  const calls = {
    confirmTransfers: { ...args, transfers: [{ out: clozer, in: scout }] },
    undoTransfers: { ...args, confirm: 1 },
    saveTeam: { ...args, squad: SWAPPED, captain: "Zeus", buff: null },
  };

  test("signed out, every call is refused", async () => {
    const { t } = await world();
    expect(await refusal(t.query(week.myWeek, LCK))).toEqual({ rule: "signedOut" });
    expect(await refusal(t.mutation(week.confirmTransfers, calls.confirmTransfers))).toEqual({ rule: "signedOut" });
    expect(await refusal(t.mutation(week.undoTransfers, calls.undoTransfers))).toEqual({ rule: "signedOut" });
    expect(await refusal(t.mutation(week.saveTeam, calls.saveTeam))).toEqual({ rule: "signedOut" });
  });

  test("another account can't name whose week it is, and its calls leave mine alone", async () => {
    const { t, myWeek } = await world();
    const mine = await myWeek();
    const jun = t.withIdentity({ subject: "jun|session" });
    await expect(jun.query(week.myWeek, { ...LCK, account: "craig" } as never)).rejects.toThrow();
    expect(await refusal(jun.mutation(week.confirmTransfers, calls.confirmTransfers))).toEqual({ rule: "noEntry" });
    expect(await refusal(jun.mutation(week.undoTransfers, calls.undoTransfers))).toEqual({ rule: "noEntry" });
    expect(await refusal(jun.mutation(week.saveTeam, calls.saveTeam))).toEqual({ rule: "noEntry" });
    expect(await myWeek()).toEqual(mine);
  });
});

test("the simulated 2026 season: a manager signs up, reads his week, saves it and reads it back (spec/15, Playing along)", async () => {
  vi.stubEnv(SIM_SETTING, "true");
  const { t, as, save } = await signUpWorld(LCK_2026_SIM);
  const SIM = { competition: "LCK", year: LCK_2026_SIM.year };
  await t.mutation(internal.admin.clock.startSimClock, { at: Date.parse(LCK_2026_SIM.gameweeks[0]!.deadline) - MS_PER_DAY });
  const market = (await t.query(api.signIn.frontDoor.frontDoor, SIM))!;
  const onSale = market.picks.map(({ id, teamId, role }) => ({ id, teamId, role }));
  const prices = new Map(market.picks.map((pick) => [pickKey(pick), pick.won]));
  const squad = autoFill({ starters: [], bench: [] }, onSale, prices, market.rules.squad, { budget: market.rules.budget, gap: market.rules.autoFillGap }, (picks) => picks[0]!);
  await save({ ...SIM, squad });

  const me = as();
  const mine = (await me.query(week.myWeek, SIM))!;
  // The page counts down on the sim's clock.
  expect(mine).toMatchObject({ simNow: mine.deadline - MS_PER_DAY, gameweek: 1, squad });
  // The bench's two trade places and another starter takes the C.
  const [captain, secondCaptain] = squad.starters.filter((s) => s.slot !== "coach" && s.pick.id !== mine.armband.captain).map((s) => s.pick.id) as [string, string];
  const benched: Squad = { ...squad, bench: [...squad.bench].reverse() };
  await me.mutation(week.saveTeam, { ...SIM, gameweek: 1, squad: benched, captain, secondCaptain, buff: "Double Captain" });
  expect(await me.query(week.myWeek, SIM)).toMatchObject({ squad: benched, armband: { captain, secondCaptain }, buff: "Double Captain" });
});
