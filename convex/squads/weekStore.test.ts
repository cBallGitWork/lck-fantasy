import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { WON_PER_M } from "../../shared/money";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import schema from "../schema";
import { refusal } from "../refusal.setup";
import { modules } from "../test.setup";
import { LCK_2027, type SeasonFile } from "../world/season";
import { lckOeId } from "../world/teams.fixture";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import type { Pick, Squad } from "./squad";
import { storedWeek, weekTransfers } from "./storedWeek";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";

const week = internal.squads.weekStore;
const LCK = { competition: "LCK", year: 2027 };
const ACCOUNT = "craig";
const at = (ms: number) => new Date(ms).toISOString();
const player = (id: string, teamId: string, role: Pick["role"]): Pick => ({ id, teamId, role });
const m = (won: number) => won * WON_PER_M;

const zeus = player("Zeus", "HLE", "top");
const oner = player("Oner", "T1", "jungle");
const faker = player("Faker", "T1", "mid");
const ruler = player("Ruler", "GEN", "bot");
const delight = player("Delight", "HLE", "support");
const clozer = player("Clozer", "BRO", "mid");
const kt = player("KT", "KT", "coach");
const clear = player("Clear", "BFX", "top");
const hype = player("Hype", "KRX", "bot");

// ₩94m of 100: a bank of 6. Faker, the priciest starter, is Captain.
const SQUAD: Squad = {
  starters: [
    { slot: "top", pick: zeus },
    { slot: "jungle", pick: oner },
    { slot: "mid", pick: faker },
    { slot: "bot", pick: ruler },
    { slot: "support", pick: delight },
    { slot: "flex", pick: clozer },
    { slot: "coach", pick: kt },
  ],
  bench: [clear, hype],
};

/** data/lck's 2027 season with three gameweeks a week apart, the first a day off; `splits` gives
 *  each gameweek's split. */
function season(splits = [1, 1, 1]): SeasonFile {
  return {
    ...LCK_2027,
    splits: [{ number: 1, name: "Split 1" }, { number: 2, name: "Split 2" }],
    gameweeks: splits.map((split, i) => ({ number: i + 1, split, deadline: at(Date.now() + MS_PER_DAY + i * 7 * MS_PER_DAY), state: "toCome" as const })),
  };
}

async function world(data = season()) {
  const t = convexTest(schema, modules);
  await t.mutation(internal.world.season.loadSeason, { data });
  const t1 = await t.run((ctx) => ctx.db.insert("teams", { name: "T1", oeId: lckOeId("T1") }));
  const { entry } = await t.mutation(internal.signIn.store.saveNewTeam, {
    ...LCK,
    account: ACCOUNT,
    squad: SQUAD,
    teamName: "Baron Steal FC",
    favouriteTeam: t1,
    country: "GB",
    agreedVersion: "2026-11-18",
  });
  const args = (gameweek: number) => ({ ...LCK, gameweek });
  const me = t.withIdentity({ subject: `${ACCOUNT}|session` });
  return {
    t,
    t1,
    entry,
    confirm: (gameweek: number, ...transfers: [Pick, Pick][]) =>
      me.mutation(week.confirmTransfers, { ...args(gameweek), transfers: transfers.map(([out, pickIn]) => ({ out, in: pickIn })) }),
    undo: (gameweek: number, confirm: number) => me.mutation(week.undoTransfers, { ...args(gameweek), confirm }),
    lineup: (gameweek: number, squad: Squad, captain: string, secondCaptain?: string) =>
      me.mutation(week.saveLineup, { ...args(gameweek), squad, captain, ...(secondCaptain === undefined ? {} : { secondCaptain }) }),
    buff: (gameweek: number, buff: string | null) => me.mutation(week.playBuff, { ...args(gameweek), buff }),
    read: (gameweek: number) => weekOf(t, entry, gameweek),
    bank: () => t.run(async (ctx) => (await ctx.db.get(entry))!.bank),
    /** Moves gameweek `number`'s deadline an hour into the past, and every earlier one before it. */
    pass: (number: number) =>
      t.run(async (ctx) => {
        for (const row of await ctx.db.query("gameweeks").collect()) {
          if (row.number <= number) await ctx.db.patch(row._id, { deadline: Date.now() - MS_PER_HOUR * (1 + number - row.number) });
        }
      }),
  };
}

/** An entry's week as `gameweek` reads it, its buy prices as an object, as a run returns them. */
const weekOf = (t: ReturnType<typeof convexTest>, entry: Id<"entries">, gameweek: number) =>
  t.run(async (ctx) => {
    const read = await storedWeek(ctx, entry, gameweek);
    return read && { ...read, buyPrices: Object.fromEntries(read.buyPrices) };
  });

/** The refusal a call throws, as the screen gets it. */
const scout = player("Scout", "NS", "mid");
const kingen = player("Kingen", "NS", "top");
const diable = player("Diable", "BFX", "bot");
const kellin = player("Kellin", "BFX", "support");

describe("transfers (spec/03)", () => {
  test("a confirm is saved: the squad arranged, the bank spent, and past the free ones a −6", async () => {
    const { confirm, read, bank, pass } = await world();
    // Before the season's first deadline: free and unlimited.
    expect(await confirm(1, [clozer, scout])).toMatchObject({ confirm: 1, bank: m(3), hit: 0 });
    await pass(1);
    // Gameweek 2 has 2 free: three transfers take one −6.
    expect(await confirm(2, [clear, kingen], [hype, diable])).toMatchObject({ confirm: 1, bank: m(0.5), free: 2, hit: 0 });
    expect(await confirm(2, [delight, kellin])).toMatchObject({ confirm: 2, bank: m(4.5), free: 2, hits: 1, hit: 6 });
    const after = (await read(2))!;
    expect(after.squad.starters.find((s) => s.slot === "support")!.pick).toEqual(kellin);
    expect(after.squad.bench).toEqual([kingen, diable]);
    expect(after.buyPrices["player:Kellin"]).toBe(m(6));
    expect(await bank()).toBe(m(4.5));
    // Gameweek 1 is as it stood at its deadline.
    expect((await read(1))!.squad.bench).toEqual([clear, hype]);
  });

  test("undo gives back the latest confirm whole: its players at their old prices, its money and its −6", async () => {
    const { t, entry, confirm, undo, read, bank, pass } = await world();
    await pass(1);
    await confirm(2, [clear, kingen], [hype, diable]);
    await confirm(2, [delight, kellin]);
    expect(await refusal(undo(2, 1))).toEqual({ rule: "notLatestConfirm", latest: 2 });
    expect(await undo(2, 2)).toMatchObject({ bank: m(3.5), free: 2, hit: 0 });
    expect((await read(2))!.squad.starters.find((s) => s.slot === "support")!.pick).toEqual(delight);
    expect((await read(2))!.buyPrices["player:Delight"]).toBe(m(10));
    expect(await bank()).toBe(m(3.5));
    await undo(2, 1);
    expect((await read(2))!.squad).toEqual(SQUAD);
    expect(await bank()).toBe(m(6));
    expect(await refusal(undo(2, 1))).toEqual({ rule: "nothingToUndo" });
    expect(await t.run((ctx) => ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry)).collect())).toEqual([]);
  });

  test("selling the Captain passes the armband to whoever starts in his slot (spec/04)", async () => {
    const { confirm, read } = await world();
    await confirm(1, [faker, player("Pyosik", "DNS", "jungle")]);
    const after = (await read(1))!;
    // No mid left but the flex Clozer, who moves to mid and takes the C; Pyosik fills the flex.
    expect(after.armband).toEqual({ captain: "Clozer" });
    expect(after.squad.starters.find((s) => s.slot === "flex")!.pick.id).toBe("Pyosik");
  });

  test("a squad nobody changed carries over the deadline as it stood, and an unused free transfer banks", async () => {
    const { t, entry, read, pass } = await world();
    await pass(2);
    expect(await read(3)).toEqual(await read(1));
    const stored = await t.run(async (ctx) => weekTransfers(ctx, (await ctx.db.get(entry))!, 3));
    // Gameweek 2's 2 free unused: 2 banked + 1, capped at 3.
    expect(stored).toEqual({ free: 3, hits: 0, hit: 0 });
  });

  test("each refusal says why, and nothing is saved", async () => {
    const { confirm, read, bank, pass } = await world();
    const before = await read(1);
    expect(await refusal(confirm(1, [clozer, player("Chovy", "GEN", "mid")]))).toEqual({ rule: "overBudget", bank: m(-6.5) });
    expect(await refusal(confirm(1, [kt, player("T1", "T1", "coach")]))).toEqual({
      rule: "transfers",
      problems: [{ rule: "overTeamCap", teamId: "T1", cap: 2, actual: 3 }],
    });
    expect(await refusal(confirm(1, [delight, scout]))).toEqual({
      rule: "transfers",
      problems: [{ rule: "roleShort", role: "support", min: 1, actual: 0 }],
    });
    expect(await refusal(confirm(1, [clozer, player("Nobody", "NS", "mid")]))).toEqual({ rule: "unpriced", pickId: "Nobody" });
    // An empty confirm is a refusal the screen can word, never a plain Error (spec/03-transfers.md:41; TR-810).
    expect(await refusal(confirm(1))).toEqual({ rule: "noTransfers" });
    expect(await read(1)).toEqual(before);
    expect(await bank()).toBe(m(6));
    await pass(1);
    expect(await refusal(confirm(1, [clozer, scout]))).toEqual({ rule: "deadlinePassed", gameweek: 1 });
    expect(await refusal(confirm(3, [clozer, scout]))).toEqual({ rule: "notOpen", gameweek: 3 });
  });

  test("a pick's team and role are his roster's, never the call's (spec/01-squad-and-slots.md:54)", async () => {
    const { confirm, read, lineup } = await world();
    // Faker sent as Gen.G's would slip past the cap of 2 from T1, with Oner and Keria in.
    await confirm(1, [faker, scout], [delight, player("Keria", "T1", "support")]);
    const before = await read(1);
    expect(await refusal(confirm(1, [scout, player("Faker", "GEN", "mid")]))).toEqual({ rule: "offRoster", pickId: "Faker" });
    expect(await refusal(confirm(1, [ruler, player("Faker", "T1", "bot")]))).toEqual({ rule: "offRoster", pickId: "Faker" });
    expect(await refusal(lineup(1, { ...before!.squad, bench: [clear, player("Hype", "T1", "bot")] }, "Ruler"))).toEqual({ rule: "notYourSquad" });
    expect(await read(1)).toEqual(before);
    // As the roster lists him he is T1's, a third from T1, and stored as the roster has him.
    expect(await refusal(confirm(1, [scout, faker]))).toMatchObject({ rule: "transfers", problems: [{ rule: "overTeamCap", teamId: "T1" }] });
    await confirm(1, [oner, player("Canyon", "GEN", "jungle")], [scout, faker]);
    expect((await read(1))!.squad.starters.find((s) => s.slot === "mid")!.pick).toEqual(faker);
  });

  test("between the splits transfers are locked until their window opens (spec/03)", async () => {
    const { t, confirm, pass } = await world(season([1, 2, 2]));
    await pass(1);
    // Gameweek 2 opens Split 2, 20 days off: its window opens 14 days before, in 6 days.
    const deadline = Date.now() + 20 * MS_PER_DAY;
    await t.run(async (ctx) => {
      const gameweek = (await ctx.db.query("gameweeks").collect()).find((row) => row.number === 2)!;
      await ctx.db.patch(gameweek._id, { deadline });
    });
    expect(await refusal(confirm(2, [clozer, scout]))).toEqual({ rule: "transfersLocked", opensAt: deadline - 14 * MS_PER_DAY });
  });
});

describe("the lineup and Captain (spec/01, spec/04)", () => {
  // Clozer and Clear swap places; Ruler takes the armband.
  const SWAPPED: Squad = {
    starters: SQUAD.starters.map((s) => (s.slot === "flex" ? { slot: "flex", pick: clear } : s)),
    bench: [hype, clozer],
  };

  test("Save stores the starters, the bench order and the Captain", async () => {
    const { lineup, read } = await world();
    await lineup(1, SWAPPED, "Ruler");
    const saved = (await read(1))!;
    expect(saved.squad).toEqual(SWAPPED);
    expect(saved.armband).toEqual({ captain: "Ruler" });
  });

  test("a lineup the rules refuse is refused with why, and after the deadline it changes nothing", async () => {
    const { lineup, read, pass } = await world();
    expect(await refusal(lineup(1, SWAPPED, "Clozer"))).toEqual({ rule: "lineup", problems: [{ rule: "armbandOffStarters", pickId: "Clozer" }] });
    const notMine = { ...SQUAD, bench: [clear, diable] };
    expect(await refusal(lineup(1, notMine, "Faker"))).toEqual({ rule: "notYourSquad" });
    const outOfRole = { starters: SQUAD.starters.map((s) => (s.slot === "top" ? { slot: "top" as const, pick: hype } : s)), bench: [clear, zeus] };
    expect(await refusal(lineup(1, outOfRole, "Faker"))).toMatchObject({ rule: "lineup", problems: [{ rule: "wrongRole", slot: "top", pickId: "Hype" }] });
    await pass(1);
    expect(await refusal(lineup(1, SWAPPED, "Ruler"))).toEqual({ rule: "deadlinePassed", gameweek: 1 });
    expect((await read(1))!.squad).toEqual(SQUAD);
  });
});

describe("buffs (spec/06)", () => {
  test("Double Captain lands the second C on the priciest starter who isn't Captain; cancelling takes it off", async () => {
    const { buff, lineup, read } = await world();
    expect(await buff(1, "Double Captain")).toEqual({ secondCaptain: "Ruler" });
    expect((await read(1))!.armband).toEqual({ captain: "Faker", secondCaptain: "Ruler" });
    expect(await refusal(lineup(1, SQUAD, "Faker"))).toEqual({ rule: "secondCaptain", doubleCaptain: true });
    await lineup(1, SQUAD, "Faker", "Zeus");
    expect((await read(1))!.armband).toEqual({ captain: "Faker", secondCaptain: "Zeus" });
    await buff(1, null);
    expect((await read(1))!.armband).toEqual({ captain: "Faker" });
    expect(await refusal(lineup(1, SQUAD, "Faker", "Zeus"))).toEqual({ rule: "secondCaptain", doubleCaptain: false });
  });

  test("one buff a gameweek, one of each a split, and one already used is refused", async () => {
    const { buff, pass, t, entry } = await world();
    await buff(1, "Bench Boost");
    expect(await refusal(buff(1, "Coach Diff"))).toEqual({ rule: "buff", problems: [{ rule: "oneBuffPerGameweek", playedBuffId: "Bench Boost" }] });
    await pass(1);
    expect(await refusal(buff(2, "Bench Boost"))).toEqual({ rule: "buff", problems: [{ rule: "noneLeftThisSplit", perSplit: 1 }] });
    expect(await refusal(buff(2, "Wildcard"))).toEqual({ rule: "noSuchBuff", buff: "Wildcard" });
    expect(await refusal(buff(2, null))).toEqual({ rule: "noBuffPlayed" });
    await buff(2, "Coach Diff");
    const plays = await t.run((ctx) => ctx.db.query("buffPlays").withIndex("by_entry", (q) => q.eq("entry", entry)).collect());
    expect(plays.map((play) => [play.gameweek, play.buff])).toEqual([[1, "Bench Boost"], [2, "Coach Diff"]]);
  });
});

describe("two regions keep separate squads (spec/16)", () => {
  test("a transfer in the LCK leaves the account's LEC squad as it was", async () => {
    const { t, confirm, read } = await world();
    const lec = { ...LCK_2027, ...season(), competition: { ...LCK_2027.competition, name: "LEC" } };
    await t.mutation(internal.world.season.loadSeason, { data: lec });
    const g2 = await t.run((ctx) => ctx.db.insert("teams", { name: "G2", oeId: "oe-g2" }));
    const { entry: lecEntry } = await t.mutation(internal.signIn.store.saveSecondTeam, {
      competition: "LEC",
      year: 2027,
      account: ACCOUNT,
      squad: SQUAD,
      teamName: "Caps Lock",
      favouriteTeam: g2,
    });
    await confirm(1, [clozer, scout]);
    expect((await read(1))!.squad.starters.find((s) => s.slot === "flex")!.pick).toEqual(scout);
    expect((await weekOf(t, lecEntry, 1))!.squad).toEqual(SQUAD);
  });
});

describe("the account is the sign-in's, never the call's (spec/09-onboarding.md:23)", () => {
  test("SQ-809: signed in as Jun, a Save sent with Minji's account is refused and her lineup stays as it was", async () => {
    const { t, t1, read } = await world();
    const team = { ...LCK, squad: SQUAD, favouriteTeam: t1, country: "KR", agreedVersion: "2026-11-18" };
    await t.mutation(internal.signIn.store.saveNewTeam, { ...team, account: "jun", teamName: "Jun FC" });
    const minjis = await read(1);
    const save = { ...LCK, gameweek: 1, squad: SQUAD, captain: "Ruler" };
    const jun = t.withIdentity({ subject: "jun" });
    await expect(jun.mutation(week.saveLineup, { ...save, account: ACCOUNT } as never)).rejects.toThrow();
    expect(await refusal(t.mutation(week.saveLineup, save))).toEqual({ rule: "signedOut" });
    await jun.mutation(week.saveLineup, save);
    expect(await read(1)).toEqual(minjis);
  });
});
