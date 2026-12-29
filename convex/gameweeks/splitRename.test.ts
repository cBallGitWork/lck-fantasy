// spec/11-live-points.md, Final (Craig, 8 Dec 2026): a player is known by his id; renamed, he keeps
// his picks, price and points. Renamed between splits, the new split's price names him by his new
// name, while his stored games keep his first (#1192).
import { describe, expect, test } from "vitest";
import { internal } from "../_generated/api";
import { OE_FIXTURE_LEAGUE, OE_FIXTURE_ROWS, OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { BRO_SQUAD, settleAll, SQUAD_PRICE, world, type Row } from "./pointsStore.fixture";
import { patchGameweek } from "./gameweek.setup";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";

const store = internal.gameweeks.pointsStore;
/** BRION's squad with Clozer, its Captain, under his new name, as the next split prices him. */
const RENAMED_SQUAD = BRO_SQUAD.map((row): Row => (row[3] === "Clozer" ? ["mid", "BRO", "mid", "ClozerNew", true] : row));

/** The world with Clozer stored, then gameweek 2 made split 2's first, still live, pricing him as
 *  `handle`, and the series played in it, the file naming him ClozerNew. */
async function renamedInSplit2(handle: string) {
  const w = await world();
  await patchGameweek(w.t, w.season, 1, { deadline: OE_GAME_1.startedAt - MS_PER_DAY });
  await patchGameweek(w.t, w.season, 2, { deadline: OE_GAME_1.startedAt - MS_PER_HOUR, split: 2, state: "live" });
  await w.t.run((ctx) => ctx.db.insert("prices", { season: w.season, fromGameweek: 2, team: "BRO", role: "mid", handle, won: SQUAD_PRICE }));
  const renamed = OE_FIXTURE_ROWS.map((row) => (row.playername === "Clozer" ? { ...row, playername: "ClozerNew" } : row));
  await w.t.mutation(internal.feeds.load.loadOracleElixir, { rows: renamed, league: OE_FIXTURE_LEAGUE });
  await settleAll(w.t);
  return w;
}

describe("a player renamed between splits (#1192)", () => {
  test("priced under his new name, he scores for a squad holding him, his Captain's points included", async () => {
    const { t, season, entry } = await renamedInSplit2("ClozerNew");
    const week = await t.action(store.weekPointsOf, { season, gameweek: 2, entry: await entry("Ace", RENAMED_SQUAD, 2) });
    expect(week.mine!.picks.find((one) => one.pick.handle === "ClozerNew")!.points).toBeGreaterThan(0);
    expect(week.mine!.total).toBe(48);
  });

  test("priced under his old name, he still scores under it", async () => {
    const { t, season, entry } = await renamedInSplit2("Clozer");
    const week = await t.action(store.weekPointsOf, { season, gameweek: 2, entry: await entry("Ace", BRO_SQUAD, 2) });
    expect(week.mine!.total).toBe(48);
  });
});
