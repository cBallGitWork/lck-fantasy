// What Home alone reads (spec/12, Home; #817): the manager's own facts, and All managers' read every manager shares (#1204).
import { describe, expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import type { TableNames } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { MS_PER_DAY } from "../../shared/time";
import { coachKey, playerKey } from "../squads/squad";
import { pricedPickKey, priceRowsOf } from "../world/season";
import { LCK } from "../world/season.fixture";
import { ownFacts } from "./homeFacts";
import { BRO_SQUAD, T1_SQUAD, world } from "./pointsStore.fixture";

const homeFacts = api.gameweeks.homeFacts.homeFacts;
const allManagers = api.gameweeks.allManagers.allManagers;

/** `world` with two managers, one on BRION and one on T1, gameweek 1's points stored and only the first `final` weeks final. */
async function managed(final: number) {
  const w = await world();
  const { t, season, entry } = w;
  const account = await t.run((ctx) => ctx.db.insert("users", {}));
  await entry(account, BRO_SQUAD);
  await entry("Bea", T1_SQUAD);
  const { tally } = await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek: 1, cursor: null });
  await t.mutation(internal.gameweeks.finishWeek.endWeek, { season, gameweek: 1, counted: [], last: false, tally });
  const at = Date.now();
  await t.run(async (ctx) => {
    for (const row of await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).collect()) {
      // Gameweek 1's deadline has passed; the rest are a day apart from tomorrow.
      await ctx.db.patch(row._id, { state: row.number <= final ? "final" : "toCome", ...(row.number > 1 && { deadline: at + (row.number - 1) * MS_PER_DAY }) });
    }
  });
  const read = () => t.withIdentity({ subject: `${account}|session` }).query(homeFacts, LCK);
  return { ...w, account, at, read };
}

/** `ctx` with every table it queries noted. */
function noted(ctx: QueryCtx) {
  const tables = new Set<TableNames>();
  const db = new Proxy(ctx.db, {
    get(target, prop) {
      if (prop === "query") {
        return (table: TableNames) => {
          tables.add(table);
          return target.query(table);
        };
      }
      const value = Reflect.get(target, prop) as unknown;
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  return { ctx: { ...ctx, db } as QueryCtx, tables };
}

describe("Home's own facts", () => {
  test("the team's name, no banner, and every deadline still to come", async () => {
    const { account, at, read } = await managed(0);
    const facts = (await read())!;
    expect(facts).toEqual({ teamName: account, simNow: null, deadlines: expect.any(Array) });
    expect(facts.deadlines[0]).toEqual({ split: 1, gameweek: 2, at: at + MS_PER_DAY });
    expect(facts.deadlines.map((one) => one.gameweek)).not.toContain(1);
  });

  test("they read no week's counts and no prices, so another manager's save leaves every Home's own read be", async () => {
    const { t, account } = await managed(1);
    const tables = await t.run(async (real) => {
      const { ctx, tables } = noted(real);
      expect(await ownFacts(ctx, account, LCK)).not.toBeNull();
      return [...tables];
    });
    expect(tables).toContain("gameweeks");
    expect(tables).not.toContain("weekPicks");
    expect(tables).not.toContain("prices");
  });

  test("nobody without a team has any", async () => {
    const { t } = await managed(0);
    const other = await t.run((ctx) => ctx.db.insert("users", {}));
    expect(await t.withIdentity({ subject: `${other}|session` }).query(homeFacts, LCK)).toBeNull();
    await expect(t.query(homeFacts, LCK)).rejects.toThrow();
  });
});

describe("All managers", () => {
  test("read with no sign-in: no star and flop before a week is final", async () => {
    const { t } = await managed(0);
    expect((await t.query(allManagers, LCK))!.starFlop).toBeNull();
  });

  test("the last final gameweek's star and flop, named, with points and ownership from its stored figures", async () => {
    const { t } = await managed(1);
    const { starFlop } = (await t.query(allManagers, LCK))!;
    const figures = (await t.query(api.gameweeks.weekFigures.weekFigures, { ...LCK, gameweek: 1 }))!;
    const worth = ({ points, effectiveOwnership }: { points: number; effectiveOwnership: number }) => points * (1 - effectiveOwnership);
    expect(starFlop!.gameweek).toBe(1);
    expect(starFlop!.stars.length).toBeGreaterThan(0);
    expect(starFlop!.flops.length).toBeGreaterThan(0);
    for (const star of starFlop!.stars) expect(worth(star)).toBeCloseTo(Math.max(...figures.picks.map(worth)));
    for (const { key, team, name, ...rest } of [...starFlop!.stars, ...starFlop!.flops]) {
      expect(figures.picks).toContainEqual(expect.objectContaining({ key, ...rest }));
      expect([name, team].every((word) => word.length > 0)).toBe(true);
    }
  });

  test("a star with no price that week is still named, with the team he played for: a player signed mid-split, or a coach (spec/02)", async () => {
    const { t, season } = await managed(1);
    const unpriced = [playerKey("LazyFeel"), coachKey("KRX")];
    await t.run(async (ctx) => {
      for (const row of await priceRowsOf(ctx, season)) if (unpriced.includes(pricedPickKey(row))) await ctx.db.delete(row._id);
      // Renamed since: the players table has his new name.
      const player = (await ctx.db.query("players").withIndex("by_handle", (q) => q.eq("handle", "LazyFeel")).unique())!;
      await ctx.db.patch(player._id, { name: "Lazy" });
    });
    const starred = async (key: string) => {
      await t.run(async (ctx) => {
        const row = (await ctx.db.query("weekFigures").first())!;
        await ctx.db.patch(row._id, { picks: row.picks.map((pick) => ({ ...pick, points: pick.key === key ? 40 : 1 })) });
      });
      return (await t.query(allManagers, LCK))!.starFlop!.stars;
    };
    expect(await starred(unpriced[0]!)).toEqual([{ key: "player:LazyFeel", name: "Lazy", team: "KRX", points: 40, effectiveOwnership: 0 }]);
    expect(await starred(unpriced[1]!)).toEqual([{ key: "coach:KRX", name: "Helper", team: "KRX", points: 40, effectiveOwnership: 0 }]);
  });

  test("none before the season is loaded", async () => {
    const { t } = await managed(0);
    expect(await t.query(allManagers, { ...LCK, year: LCK.year + 100 })).toBeNull();
  });
});
