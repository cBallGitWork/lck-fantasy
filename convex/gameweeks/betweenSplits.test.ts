// The break between two splits (spec/03, Between the splits).
import { describe, expect, test } from "vitest";
import { api } from "../_generated/api";
import { MS_PER_DAY } from "../../shared/time";
import { LCK } from "../world/season.fixture";
import { onlyStagesStored } from "./gameweek.setup";
import { world } from "./pointsStore.fixture";

const FIRST_DEADLINE = Date.parse("2027-07-21T07:45:00Z");

/** `world` with its gameweeks up to `final` final, and those from `opens` on in Split 2; none past `opens` where its dates aren't out.
 *  With `stagesStored`, only the stages with weeks stored are left, so Split 1 has none still to load. Read by `read`, the break by default. */
async function broken({ final, opens, dated = true, stagesStored = false, closedTest = false, read = "betweenSplits" }: { final: number; opens: number; dated?: boolean; stagesStored?: boolean; closedTest?: boolean; read?: "betweenSplits" | "lastDays" }) {
  const { t, season } = await world();
  await t.run(async (ctx) => {
    await ctx.db.patch(season, { splits: [{ number: 1, name: "Split 1", ...(closedTest && { closedTest }) }, { number: 2, name: "Split 2" }] });
    for (const row of await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).collect()) {
      if (row.number >= opens && !dated) await ctx.db.delete(row._id);
      else await ctx.db.patch(row._id, { state: row.number <= final ? "final" : "toCome", ...(row.number >= opens && { split: 2, deadline: FIRST_DEADLINE + (row.number - opens) * 7 * MS_PER_DAY }) });
    }
  });
  if (stagesStored) await onlyStagesStored(t, season);
  return t.query(api.gameweeks.betweenSplits[read], LCK);
}

describe("the break between two splits", () => {
  test("starts once the split's last gameweek is final: transfers open two weeks before the next split's first deadline (TR-097)", async () => {
    const read = await broken({ final: 2, opens: 3 });
    expect(read).toMatchObject({ simNow: null, split: 1, name: "Split 1", gameweek: 2, next: { split: 2, name: "Split 2", deadline: FIRST_DEADLINE, opensAt: FIRST_DEADLINE - 14 * MS_PER_DAY } });
    expect(read!.teams.map(({ code }) => code)).toContain("T1");
  });

  test("none after a closed test: the next split starts the season, open from launch (#1214)", async () => {
    expect(await broken({ final: 2, opens: 3, closedTest: true })).toBeNull();
  });

  test("not while the split's last gameweek is still being played, nor part-way through a split", async () => {
    expect(await broken({ final: 1, opens: 3 })).toBeNull();
    expect(await broken({ final: 1, opens: 4 })).toBeNull();
    expect(await broken({ final: 0, opens: 3 })).toBeNull();
  });

  test("the next split has no dates until its gameweeks are stored", async () => {
    expect(await broken({ final: 2, opens: 3, dated: false, stagesStored: true })).toMatchObject({ split: 1, gameweek: 2, next: null });
  });

  test("not while a stage of the split has no weeks stored, such as the play-offs added once their dates are out (#1198)", async () => {
    expect(await broken({ final: 2, opens: 3, dated: false })).toBeNull();
  });
});

// A manager with no team that split sees the break's empty squad in its last days (spec/09; Craig, 30 Dec 2026, #1354).
describe("a split's last days, its last deadline passed and its last gameweek still being played", () => {
  test("with the next split's dates not out, read as the break with no dates", async () => {
    expect(await broken({ final: 1, opens: 3, dated: false, stagesStored: true, read: "lastDays" })).toMatchObject({ split: 1, name: "Split 1", gameweek: 2, next: null });
  });

  test("none once the next split's dates are in, nor once the gameweek is final, nor while a stage of the split has no weeks stored", async () => {
    expect(await broken({ final: 1, opens: 3, read: "lastDays" })).toBeNull();
    expect(await broken({ final: 2, opens: 3, dated: false, stagesStored: true, read: "lastDays" })).toBeNull();
    expect(await broken({ final: 1, opens: 3, dated: false, read: "lastDays" })).toBeNull();
  });
});
