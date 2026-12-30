// All managers' counts kept as the week goes (spec/12, Home; #1019): each save's Captains and transfers added to its
// gameweek's rows, a squad nobody changed carried over, and All managers read from them.
import { describe, expect, test, vi } from "vitest";
import { api } from "../_generated/api";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { clearEntry } from "../admin/wipe";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { MS_PER_DAY } from "../../shared/time";
import { clozer, scout, SQUAD } from "../signIn/store.setup";
import { LCK, withLimitless } from "../world/season.fixture";
import { weekPicksOf } from "./weekPicks";
import { season, week, world as weekWorld } from "./weekStore.setup";

const world = () => weekWorld(withLimitless(season([1, 1, 1, 2])));
type World = Awaited<ReturnType<typeof world>>;

/** A gameweek's counts as Home reads them, only those not 0, by key. */
const counts = ({ t, seasonId }: World, gameweek: number) =>
  t.run(async (ctx) => {
    const rows = await weekPicksOf(ctx, { season: seasonId, gameweek, splitStart: gameweek > 3 ? 4 : 1 });
    const shown = rows.map(({ key, ...row }) => [key, Object.fromEntries(Object.entries(row).filter(([, n]) => n !== 0))] as const);
    return Object.fromEntries(shown.filter(([, row]) => Object.keys(row).length > 0));
  });
/** All managers as Home reads it, with no sign-in. */
const facts = ({ t }: World) => t.query(api.gameweeks.allManagers.allManagers, LCK);

describe("the counts", () => {
  test("a new team counts its Captain; a confirm its transfers, and its Undo takes them off again", async () => {
    const w = await world();
    expect(await counts(w, 1)).toEqual({ "player:Faker": { saved: 1 } });
    await w.confirm(1, [clozer, scout]);
    expect(await counts(w, 1)).toEqual({ "player:Faker": { saved: 1 }, "player:Scout": { bought: 1 }, "player:Clozer": { sold: 1 } });
    await w.undo(1, 1);
    expect(await counts(w, 1)).toEqual({ "player:Faker": { saved: 1 } });
  });

  test("a new Captain moves the count, and an unchanged squad's Captain carries into the next week, its transfers not", async () => {
    const w = await world();
    await w.confirm(1, [clozer, scout]);
    await w.lineup(1, (await w.read(1))!.squad, "Ruler");
    await w.pass(1);
    expect(await counts(w, 1)).toEqual({ "player:Ruler": { saved: 1 }, "player:Scout": { bought: 1 }, "player:Clozer": { sold: 1 } });
    expect(await counts(w, 2)).toEqual({ "player:Ruler": { saved: 1 } });
    expect(await counts(w, 3)).toEqual({ "player:Ruler": { saved: 1 } });
    // A new split wipes every team (spec/03): nothing carries into it.
    expect(await counts(w, 4)).toEqual({});
  });

  test("Double Captain's second counts in its week alone", async () => {
    const w = await world();
    await w.pass(1);
    await w.buff(2, "Double Captain");
    expect(await counts(w, 2)).toEqual({ "player:Faker": { saved: 1 }, "player:Ruler": { second: 1 } });
    await w.buff(2, null);
    expect(await counts(w, 2)).toEqual({ "player:Faker": { saved: 1 } });
    await w.buff(2, "Double Captain");
    await w.pass(2);
    expect(await counts(w, 3)).toEqual({ "player:Faker": { saved: 1 } });
  });

  test("under Limitless the week's own Captain counts in place of the saved one's, which carries on after it (spec/06)", async () => {
    const w = await world();
    await w.pass(1);
    await w.buff(2, "Limitless");
    await w.lineup(2, SQUAD, "Ruler");
    const two = await counts(w, 2);
    expect(two["player:Faker"]).toEqual({ saved: 1, limitless: -1 });
    expect(two["player:Ruler"]).toEqual({ limitless: 1 });
    await w.pass(2);
    expect(await counts(w, 3)).toEqual({ "player:Faker": { saved: 1 } });
  });

  test("a team that goes takes its part of the open week's counts with it", async () => {
    const w = await world();
    await w.confirm(1, [clozer, scout]);
    await w.t.run((ctx) => clearEntry(ctx, w.entry));
    expect(await counts(w, 1)).toEqual({});
  });

  test("a team that goes with no week open stays in the passed week's counts and is left out of its split's next week, loaded later (#1329)", async () => {
    const w = await world();
    const { entry: bob } = await w.save({ account: "bob" });
    await w.save({ account: "cat" });
    await w.as("cat").mutation(week.saveLineup, { ...LCK, gameweek: 1, squad: SQUAD, captain: "Ruler" });
    // Gameweeks 2 to 4 not loaded yet, and 1's deadline passed: no week is open.
    const later = await w.t.run(async (ctx) => {
      const rows = (await ctx.db.query("gameweeks").collect()).filter(({ number }) => number > 1);
      for (const row of rows) await ctx.db.delete(row._id);
      return rows.map(({ _id, _creationTime, ...row }) => row);
    });
    await w.pass(1);
    await w.t.run((ctx) => clearEntry(ctx, w.entry));
    await w.t.run((ctx) => clearEntry(ctx, bob));
    await w.t.run(async (ctx) => {
      for (const row of later) await ctx.db.insert("gameweeks", { ...row, deadline: row.number === 2 ? Date.now() + MS_PER_DAY : row.deadline });
    });
    expect(await counts(w, 1)).toEqual({ "player:Faker": { saved: 2, gone: 2 }, "player:Ruler": { saved: 1 } });
    expect(await counts(w, 2)).toEqual({ "player:Ruler": { saved: 1 } });
    const [one, two] = (await facts(w))!.managers;
    expect(one).toMatchObject({ gameweek: 1, managers: 3, captained: { key: "player:Faker", count: 2 } });
    expect(two).toMatchObject({ gameweek: 2, managers: 1, captained: { key: "player:Ruler", count: 1 } });
  });
});

describe("a card's transfers this week (spec/12, The player card: Header)", () => {
  const transfers = ({ t }: World, key: string) => t.query(api.gameweeks.allManagers.pickTransfers, { ...LCK, key });

  test("none before the season's first deadline, though a team is saved", async () => {
    const w = await world();
    await w.confirm(1, [clozer, scout]);
    expect(await transfers(w, "player:Scout")).toBeNull();
  });

  test("the week whose deadline is next: an undone one isn't counted, and each deadline starts again at 0", async () => {
    const w = await world();
    await w.pass(1);
    expect(await transfers(w, "player:Scout")).toEqual({ in: 0, out: 0 });
    await w.confirm(2, [clozer, scout]);
    await w.undo(2, 1);
    await w.confirm(2, [clozer, scout]);
    expect(await transfers(w, "player:Scout")).toEqual({ in: 1, out: 0 });
    expect(await transfers(w, "player:Clozer")).toEqual({ in: 0, out: 1 });
    await w.pass(2);
    expect(await transfers(w, "player:Scout")).toEqual({ in: 0, out: 0 });
  });

  describe("after a closed test, the season starts with the next split (spec/10, The road to launch; #1214, #1317)", () => {
    /** Split 1 is gameweeks 1 to 3, Split 2 gameweeks 4 and 5; Split 1 a closed test when `closedTest`. */
    const twoSplits = async (closedTest: boolean) => {
      const data = season([1, 1, 1, 2, 2]);
      return weekWorld(closedTest ? { ...data, splits: [{ ...data.splits[0]!, closedTest }, data.splits[1]!] } : data);
    };
    /** Split 1's deadlines passed, and Split 2's first a day off, its window open. */
    const testOver = async (w: World) => {
      await w.pass(3);
      await patchGameweek(w.t, w.seasonId, 4, { deadline: Date.now() + MS_PER_DAY });
    };

    test("the test's deadlines don't count: none until Split 2's first has passed, though a team is changed", async () => {
      const w = await twoSplits(true);
      await testOver(w);
      expect(await transfers(w, "player:Scout")).toBeNull();
      await w.saveSplitTeam(4, SQUAD);
      await w.confirm(4, [clozer, scout]);
      expect(await transfers(w, "player:Scout")).toBeNull();
      await w.pass(4);
      expect(await transfers(w, "player:Scout")).toEqual({ in: 0, out: 0 });
    });

    test("in the test itself they show from its own first deadline", async () => {
      const w = await twoSplits(true);
      await w.pass(1);
      expect(await transfers(w, "player:Scout")).toEqual({ in: 0, out: 0 });
      await w.confirm(2, [clozer, scout]);
      expect(await transfers(w, "player:Scout")).toEqual({ in: 1, out: 0 });
    });

    test("a split after one played for real shows them from its start", async () => {
      const w = await twoSplits(false);
      await testOver(w);
      expect(await transfers(w, "player:Scout")).toEqual({ in: 0, out: 0 });
    });
  });

  test("a Limitless week's transfers count (spec/06)", async () => {
    const w = await world();
    await w.pass(1);
    await w.buff(2, "Limitless");
    await w.confirm(2, [clozer, scout]);
    expect(await transfers(w, "player:Scout")).toEqual({ in: 1, out: 0 });
  });
});

describe("All managers", () => {
  test("the most captained as a count of managers, and the most bought and sold, for the last deadline's week and the open one", async () => {
    const w = await world();
    expect((await facts(w))!.managers).toEqual([{ gameweek: 1, managers: 1, captained: { key: "player:Faker", name: "Faker", team: "T1", count: 1 }, bought: null, sold: null }]);
    await w.pass(1);
    await w.confirm(2, [clozer, scout]);
    await w.buff(2, "Double Captain");
    const [one, two] = (await facts(w))!.managers;
    expect(one).toMatchObject({ gameweek: 1, managers: 1, bought: null });
    // Faker and Ruler each Captain to one manager: the dearer is named (Overall's Captains by tier break a tie so).
    expect(two).toEqual({
      gameweek: 2, managers: 1,
      captained: { key: "player:Faker", name: "Faker", team: "T1", count: 1 },
      bought: { key: "player:Scout", name: "Scout", team: "NS", count: 1 },
      sold: { key: "player:Clozer", name: "Clozer", team: "BRO", count: 1 },
    });
  });
});
