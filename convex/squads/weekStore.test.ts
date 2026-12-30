import { describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { refusal } from "../refusal.setup";
import { LCK_2027 } from "../world/season";
import { LCK_2026_SIM } from "../world/simSeason";
import { MS_PER_MINUTE } from "../../shared/time";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import type { Squad } from "./squad";
import {
  ACCOUNT, AGREED_VERSION, SQUAD, clear, clozer, delight, diable, faker, hype, kellin, kingen, kt, oner, player, ruler, scout, zeus,
} from "../signIn/store.setup";
import { LCK } from "../world/season.fixture";
import { storeTeam } from "../world/teams.fixture";
import { m } from "./squads.fixture";
import { season, week, weekOf, weekTransfers, won, world } from "./weekStore.setup";

/** The manager as one who joined for `gameweek`: his first, and his picks saved for it. */
const joinIn = (t: Awaited<ReturnType<typeof world>>["t"], entry: Id<"entries">, gameweek: number) =>
  t.run(async (ctx) => {
    await ctx.db.patch(entry, { firstGameweek: gameweek });
    for (const row of await ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", entry)).collect()) await ctx.db.patch(row._id, { gameweek });
  });

describe("transfers (spec/03)", () => {
  test("a confirm is saved: the squad arranged, the bank spent, and past the free ones a −6", async () => {
    const { confirm, read, bank, pass } = await world();
    // Before the season's first deadline: free and unlimited.
    expect(await confirm(1, [clozer, scout])).toMatchObject({ confirm: 1, bank: m(3), hit: 0 });
    await pass(1);
    // Gameweek 2 has 3 free: four transfers take one −6.
    expect(await confirm(2, [clear, kingen], [hype, diable])).toMatchObject({ confirm: 1, bank: m(0.5), free: 3, hit: 0 });
    expect(await confirm(2, [delight, kellin], [scout, clozer])).toEqual({ confirm: 2, bank: m(7.5), free: 3, hits: 1, hit: 6 });
    const after = (await read(2))!;
    expect(after.squad.starters.find((s) => s.slot === "support")!.pick).toEqual(kellin);
    expect(after.squad.bench).toEqual([kingen, diable]);
    expect(after.buyPrices["player:Kellin"]).toBe(m(6));
    expect(await bank()).toBe(m(7.5));
    // Gameweek 1 is as it stood at its deadline.
    expect((await read(1))!.squad.bench).toEqual([clear, hype]);
  });

  test("undo gives back the latest confirm whole: its players at their old prices, its money and its −6", async () => {
    const { t, entry, confirm, undo, read, bank, pass } = await world();
    await pass(1);
    await confirm(2, [clear, kingen], [hype, diable]);
    expect(await confirm(2, [delight, kellin], [clozer, scout])).toMatchObject({ hits: 1, hit: 6 });
    expect(await refusal(undo(2, 1))).toEqual({ rule: "notLatestConfirm", latest: 2 });
    expect(await undo(2, 2)).toEqual({ bank: m(3.5), free: 3, hits: 0, hit: 0 });
    expect((await read(2))!.squad.starters.find((s) => s.slot === "support")!.pick).toEqual(delight);
    expect((await read(2))!.buyPrices["player:Delight"]).toBe(m(10));
    expect(await bank()).toBe(m(3.5));
    await undo(2, 1);
    expect((await read(2))!.squad).toEqual(SQUAD);
    expect(await bank()).toBe(m(6));
    expect(await refusal(undo(2, 1))).toEqual({ rule: "nothingToUndo" });
    expect(await t.run((ctx) => ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry)).collect())).toEqual([]);
  });

  test("undo gives back the free transfer it used, banked no higher than 3 (spec/03)", async () => {
    const { t, entry, confirm, undo, pass } = await world(season([1, 1, 1, 1]));
    await pass(2);
    expect(await confirm(3, [clear, kingen])).toMatchObject({ free: 3, hit: 0 });
    await undo(3, 1);
    // Gameweek 3's 3 free, all unused again, and gameweek 4's 1: capped at 3.
    expect(await t.run(async (ctx) => weekTransfers(ctx, (await ctx.db.get(entry))!, 4))).toMatchObject({ free: 3 });
  });

  test("TR-080, TR-083: a buy-back or onward sale in a later confirm is a new transfer (Craig, 8 Dec 2026)", async () => {
    const { confirm, read, pass } = await world();
    await pass(1);
    // Gameweek 2 has 3 free: all go on the first confirm, so buying Clear back costs −6.
    await confirm(2, [clear, kingen], [hype, diable], [clozer, scout]);
    expect(await confirm(2, [kingen, clear])).toMatchObject({ confirm: 2, free: 3, hits: 1, hit: 6 });
    // Diable, bought in the first confirm, sold on in a third: another −6.
    expect(await confirm(2, [diable, hype])).toMatchObject({ confirm: 3, free: 3, hits: 2, hit: 12 });
    expect((await read(2))!.squad.bench).toEqual([clear, hype]);
  });

  test("selling the Captain passes the armband to whoever starts in his slot (spec/04)", async () => {
    const { confirm, read } = await world();
    await confirm(1, [faker, player("Pyosik", "DNS", "jungle")]);
    const after = (await read(1))!;
    // No mid left but the flex Clozer, who moves to mid and takes the C; Pyosik fills the flex.
    expect(after.armband).toEqual({ captain: "Clozer" });
    expect(after.squad.starters.find((s) => s.slot === "flex")!.pick.id).toBe("Pyosik");
  });

  test("a sold Captain's C goes to the new player who starts in his slot, not the old bench's, however the sales are paired (spec/03, spec/04)", async () => {
    const pyosik = player("Pyosik", "DNS", "jungle");
    const cuzz = player("Cuzz", "KT", "jungle");
    for (const crossed of [true, false]) {
      const { confirm, lineup, read } = await world();
      await confirm(1, [clear, cuzz]);
      await lineup(1, { ...SQUAD, bench: [cuzz, hype] }, "Oner");
      await (crossed ? confirm(1, [oner, scout], [hype, pyosik]) : confirm(1, [oner, pyosik], [hype, scout]));
      const after = (await read(1))!;
      expect(after.squad.starters.find((s) => s.slot === "jungle")!.pick.id).toBe("Pyosik");
      expect(after.squad.bench.map((p) => p.id)).toEqual(["Cuzz", "Scout"]);
      expect(after.armband).toEqual({ captain: "Pyosik" });
    }
  });

  test("undo after selling the Captain puts the squad back as it was, Faker in his slot wearing C (spec/03; #686)", async () => {
    const { confirm, undo, read } = await world();
    const before = (await read(1))!;
    await confirm(1, [faker, player("Pyosik", "DNS", "jungle")]);
    await undo(1, 1);
    expect((await read(1))!).toEqual(before);
    expect(before.armband).toEqual({ captain: "Faker" });
  });

  test("undo of a sale that isn't the Captain's leaves the armband where it was", async () => {
    const { confirm, undo, read, lineup } = await world();
    await lineup(1, SQUAD, "Zeus");
    await confirm(1, [clozer, scout]);
    await undo(1, 1);
    expect((await read(1))!.armband).toEqual({ captain: "Zeus" });
    expect((await read(1))!.squad).toEqual(SQUAD);
  });

  test("undo of a confirm of several, the Captain's sale among them, puts the squad back as it was", async () => {
    const { confirm, undo, read } = await world();
    const before = (await read(1))!;
    await confirm(1, [clozer, scout], [faker, player("Pyosik", "DNS", "jungle")]);
    await undo(1, 1);
    expect((await read(1))!).toEqual(before);
  });

  test("a confirm saved before its rows kept the week before it is undone by arranging the squad again", async () => {
    const { t, entry, confirm, undo, read } = await world();
    await confirm(1, [faker, player("Pyosik", "DNS", "jungle")]);
    await t.run(async (ctx) => {
      const rows = await ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
      for (const row of rows) await ctx.db.patch(row._id, { weekBefore: undefined });
    });
    await undo(1, 1);
    const after = (await read(1))!;
    expect(after.squad.starters.map((s) => s.pick.id).sort()).toEqual(SQUAD.starters.map((s) => s.pick.id).sort());
    expect(after.armband).toEqual({ captain: "Clozer" });
  });

  test("undo after selling a Captain keeps Double Captain's second C as the buff stands now (spec/04)", async () => {
    const { confirm, undo, read, buff } = await world();
    await buff(1, "Double Captain");
    await confirm(1, [faker, player("Pyosik", "DNS", "jungle")]);
    await undo(1, 1);
    expect((await read(1))!.armband).toEqual({ captain: "Faker", secondCaptain: "Ruler" });
    // Played after the confirm: the second C lands anew; cancelled after it: off.
    await confirm(1, [faker, player("Pyosik", "DNS", "jungle")]);
    await buff(1, null);
    await undo(1, 1);
    expect((await read(1))!.armband).toEqual({ captain: "Faker" });
    await confirm(1, [faker, player("Pyosik", "DNS", "jungle")]);
    await buff(1, "Double Captain");
    await undo(1, 1);
    expect((await read(1))!.armband).toEqual({ captain: "Faker", secondCaptain: "Ruler" });
  });

  test("a squad nobody changed carries over the deadline as it stood, and an unused free transfer banks", async () => {
    const { t, entry, read, pass } = await world();
    await pass(2);
    expect(await read(3)).toEqual(await read(1));
    const stored = await t.run(async (ctx) => weekTransfers(ctx, (await ctx.db.get(entry))!, 3));
    // Gameweek 2's 3 free unused: 3 banked + 1, capped at 3.
    expect(stored).toEqual({ free: 3, hits: 0, hit: 0 });
  });

  test("a late joiner's first week is unlimited, and he has 1 free transfer the week after (spec/09, Craig, 8 Dec 2026)", async () => {
    const { t, entry, confirm, pass } = await world();
    await joinIn(t, entry, 2);
    await pass(1);
    expect(await confirm(2, [clear, kingen], [hype, diable], [delight, kellin])).toMatchObject({ hit: 0 });
    await pass(2);
    expect(await t.run(async (ctx) => weekTransfers(ctx, (await ctx.db.get(entry))!, 3))).toMatchObject({ free: 1 });
  });

  test("a knockout stage's own team cap and raised budget rule its gameweeks alone (spec/03, spec/10)", async () => {
    const data = season();
    const playoffs = { name: "Playoffs", split: 1, teamCap: 3, budget: m(110), unlimitedTransfers: false };
    const { confirm, pass } = await world({
      ...data,
      stages: [playoffs],
      gameweeks: data.gameweeks.map((gameweek) => (gameweek.number === 2 ? { ...gameweek, stage: playoffs.name } : gameweek)),
    });
    const chovy = player("Chovy", "GEN", "mid");
    expect(await refusal(confirm(1, [clozer, chovy]))).toEqual({ rule: "overBudget", bank: m(-6.5) });
    await pass(1);
    expect(await confirm(2, [clozer, chovy])).toMatchObject({ bank: m(-6.5) });
    // Gen.G's coach beside Ruler and Chovy: a third from one team.
    expect(await confirm(2, [kt, player("GEN", "GEN", "coach")])).toMatchObject({ confirm: 2 });
  });

  test("a knockout week's transfers are ordinary: its second costs −6, and one unused banks (spec/03, Knockouts; Craig, 21 Dec 2026)", async () => {
    const data = season([1, 1, 1, 1]);
    const roadToMsi = LCK_2026_SIM.stages!.find((stage) => stage.name === "Road to MSI")!;
    const { t, entry, confirm, undo, pass } = await world({
      ...data,
      stages: [roadToMsi],
      gameweeks: data.gameweeks.map((gameweek) => (gameweek.number === 3 ? { ...gameweek, stage: roadToMsi.name } : gameweek)),
    });
    const freeInWeek4 = () => t.run(async (ctx) => (await weekTransfers(ctx, (await ctx.db.get(entry))!, 4)).free);
    await pass(1);
    // Gameweek 2's 3 free all used, so the knockout week has its own 1.
    await confirm(2, [clear, kingen], [hype, diable], [delight, kellin]);
    await pass(2);
    expect(await freeInWeek4()).toBe(2);
    expect(await confirm(3, [clozer, scout])).toMatchObject({ free: 1, hits: 0, hit: 0 });
    expect(await confirm(3, [kingen, clear])).toMatchObject({ free: 1, hits: 1, hit: 6 });
    expect(await freeInWeek4()).toBe(1);
    await undo(3, 2);
    await undo(3, 1);
    expect(await freeInWeek4()).toBe(2);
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

  test("a confirm buying a player already held, as a kept one sent after another device's, is refused and saves nothing (#1316)", async () => {
    const { t, entry, confirm, read, bank, pass } = await world();
    await pass(1);
    await confirm(2, [hype, scout]);
    const transfers = () => t.run(async (ctx) => weekTransfers(ctx, (await ctx.db.get(entry))!, 2));
    const [before, bankBefore, transfersBefore] = [await read(2), await bank(), await transfers()];
    expect(await refusal(confirm(2, [faker, scout]))).toEqual({
      rule: "transfers",
      problems: [{ rule: "pickedTwice", pickId: "Scout" }],
    });
    expect(await read(2)).toEqual(before);
    expect(await bank()).toBe(bankBefore);
    expect(await transfers()).toEqual(transfersBefore);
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

  describe("selling (spec/02, Selling)", () => {
    test("a sale pays the buying price plus half the rise; a fall is taken in full", async () => {
      const { price, confirm, undo, pass } = await world();
      await pass(1);
      await price(zeus, 2, won("Zeus") + m(0.4));
      // Up ₩0.4m since he was bought: he sells for ₩0.2m more.
      expect(await confirm(2, [zeus, kingen])).toMatchObject({ bank: m(6) + won("Zeus") + m(0.2) - won("Kingen") });
      await undo(2, 1);
      await price(zeus, 3, won("Zeus") - m(0.4));
      await pass(2);
      expect(await confirm(3, [zeus, kingen])).toMatchObject({ bank: m(6) + won("Zeus") - m(0.4) - won("Kingen") });
    });

    test("undo gives back what he was bought at, not what he sold for, so selling him again pays the same (spec/03)", async () => {
      const { price, confirm, undo, read, pass } = await world();
      await pass(1);
      await price(zeus, 2, won("Zeus") + m(0.4));
      const { bank } = await confirm(2, [zeus, kingen]);
      await undo(2, 1);
      expect((await read(2))!.buyPrices["player:Zeus"]).toBe(won("Zeus"));
      expect(await confirm(2, [zeus, kingen])).toMatchObject({ bank });
    });
  });

  test("TR-420: just after a deadline the next week loads, no confirm at the old prices; then it trades at the new", async () => {
    const { t, confirm, bank, pass, price } = await world();
    // Week 1's deadline 10 minutes ago, inside data/lck's 60 loading minutes; the move not yet stored.
    await pass(1, 10 * MS_PER_MINUTE);
    const deadline = await t.run(async (ctx) => (await ctx.db.query("gameweeks").collect()).find((row) => row.number === 1)!.deadline);
    expect(await refusal(confirm(2, [clozer, scout]))).toEqual({ rule: "loading", opensAt: deadline + LCK_2027.settings.transfers.loadingMinutes! * MS_PER_MINUTE });
    expect(await bank()).toBe(m(6));
    // The move lands in the window: Scout rises ₩0.2m from week 2. Once loaded, he costs the new price.
    await price(scout, 2, m(8) + m(0.2));
    await pass(1);
    expect(await confirm(2, [clozer, scout])).toMatchObject({ bank: m(3) - m(0.2) });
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

  test("the second C never lands on the coach, however dear (spec/04)", async () => {
    const { buff, pass, price } = await world();
    await pass(1);
    await price(kt, 2, m(20));
    expect(await buff(2, "Double Captain")).toEqual({ secondCaptain: "Ruler" });
  });

  test("two starters level on price: the second C lands on the first in slot order", async () => {
    const { buff, pass, price } = await world();
    await pass(1);
    await price(zeus, 2, won("Ruler"));
    expect(await buff(2, "Double Captain")).toEqual({ secondCaptain: "Zeus" });
  });

  test("a sold Captain's C landing on the second Captain passes the second C on, so there are still two (spec/04)", async () => {
    const { buff, lineup, confirm, read } = await world();
    await buff(1, "Double Captain");
    await lineup(1, SQUAD, "Faker", "Clozer");
    // Clozer moves from flex to mid and takes the C; Pyosik fills the flex and takes his second C.
    await confirm(1, [faker, player("Pyosik", "DNS", "jungle")]);
    expect((await read(1))!.armband).toEqual({ captain: "Clozer", secondCaptain: "Pyosik" });
  });

  test("a squad carried over from a Double Captain week has one Captain, and each save after it keeps one (spec/04)", async () => {
    const { t, entry, read, buff, confirm, pass } = await world();
    await buff(1, "Double Captain");
    const played = await read(1);
    await pass(1);
    expect(await read(1)).toEqual(played);
    expect((await read(2))!).toEqual({ ...played!, armband: { captain: "Faker" } });
    await buff(2, "Remake");
    await confirm(2, [clozer, scout]);
    expect((await read(2))!.armband).toEqual({ captain: "Faker" });
    const rows = await t.run((ctx) => ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", 2)).collect());
    expect(rows.filter((row) => row.captain)).toHaveLength(1);
  });

  test("one buff a gameweek, one of each a split, and one already used is refused", async () => {
    const { buff, pass, t, entry } = await world(season([1, 1, 1]));
    await pass(1);
    await buff(2, "Double Captain");
    expect(await refusal(buff(2, "Remake"))).toEqual({ rule: "buff", problems: [{ rule: "oneBuffPerGameweek", playedBuffId: "Double Captain" }] });
    await pass(2);
    expect(await refusal(buff(3, "Double Captain"))).toEqual({ rule: "buff", problems: [{ rule: "noneLeftThisSplit", perSplit: 1 }] });
    expect(await refusal(buff(3, "Bench Boost"))).toEqual({ rule: "noSuchBuff", buff: "Bench Boost" });
    expect(await refusal(buff(3, null))).toEqual({ rule: "noBuffPlayed" });
    await buff(3, "Remake");
    const plays = await t.run((ctx) => ctx.db.query("buffPlays").withIndex("by_entry", (q) => q.eq("entry", entry)).collect());
    expect(plays.map((play) => [play.gameweek, play.buff])).toEqual([[2, "Double Captain"], [3, "Remake"]]);
  });
});

describe("Remake (spec/06)", () => {
  test("the bank is kept and the week after still adds 1: 2 in hand going in, 3 after", async () => {
    const { t, entry, confirm, buff, pass } = await world(season([1, 1, 1, 1]));
    const freeIn = (gameweek: number) => t.run(async (ctx) => (await weekTransfers(ctx, (await ctx.db.get(entry))!, gameweek)).free);
    await pass(1);
    await confirm(2, [clear, kingen], [hype, diable]);
    await pass(2);
    expect(await freeIn(3)).toBe(2);
    await confirm(3, [kingen, clear], [diable, hype], [delight, kellin], [clozer, scout]);
    expect(await freeIn(4)).toBe(1);
    await buff(3, "Remake");
    expect(await freeIn(4)).toBe(3);
  });

  test("refused in a week already unlimited: the split's first, a later split's, a late joiner's own", async () => {
    const already = { rule: "buff", problems: [{ rule: "alreadyUnlimited" }] };
    const first = await world();
    expect(await refusal(first.buff(1, "Remake"))).toEqual(already);
    const late = await world();
    await joinIn(late.t, late.entry, 2);
    await late.pass(1);
    expect(await refusal(late.buff(2, "Remake"))).toEqual(already);
    const split2 = await world(season([1, 2, 2]));
    await split2.pass(1);
    await split2.saveSplitTeam(2, SQUAD);
    expect(await refusal(split2.buff(2, "Remake"))).toEqual(already);
  });
});

describe("two regions keep separate squads (spec/16)", () => {
  test("a transfer in the LCK leaves the account's LEC squad as it was", async () => {
    const { t, me, confirm, read } = await world();
    const lec = { ...LCK_2027, ...season(), competition: { ...LCK_2027.competition, name: "LEC" } };
    await t.mutation(internal.world.season.loadSeason, { data: lec });
    const g2 = await t.run((ctx) => storeTeam(ctx, "G2"));
    const { entry: lecEntry } = await me.mutation(api.signIn.store.saveSecondTeam, {
      competition: "LEC",
      year: 2027,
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
    const team = { ...LCK, squad: SQUAD, favouriteTeam: t1, country: "South Korea", agreedVersion: AGREED_VERSION };
    const jun = t.withIdentity({ subject: "jun" });
    await jun.mutation(api.signIn.store.saveNewTeam, { ...team, teamName: "Jun FC" });
    const minjis = await read(1);
    const save = { ...LCK, gameweek: 1, squad: SQUAD, captain: "Ruler" };
    await expect(jun.mutation(week.saveLineup, { ...save, account: ACCOUNT } as never)).rejects.toThrow();
    expect(await refusal(t.mutation(week.saveLineup, save))).toEqual({ rule: "signedOut" });
    await jun.mutation(week.saveLineup, save);
    expect(await read(1)).toEqual(minjis);
  });
});
