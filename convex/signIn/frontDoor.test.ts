import { describe, expect, test } from "vitest";
import { MS_PER_DAY } from "../../shared/time";
import { api } from "../_generated/api";
import { LCK, season, world } from "./store.setup";

const frontDoor = api.signIn.frontDoor.frontDoor;

describe("the front door reads the server (spec/09, Picking as a guest; Craig, 10 Dec 2026)", () => {
  test("a guest reads the players at the prices Save team buys at, the teams and the next deadline", async () => {
    // Faker rises to 24.8m from gameweek 2, the first deadline still to come.
    const data = season([{ team: "T1", role: "mid", handle: "Faker", won: 24_800_000 }]);
    const { t, t1 } = await world(data);
    const read = await t.query(frontDoor, LCK);
    expect(read).toMatchObject({
      split: "Split 1",
      gameweek: 2,
      deadline: Date.parse(data.gameweeks[1]!.deadline),
      rules: { budget: 100_000_000, squad: { teamCap: 2 } },
      teams: [{ id: t1, code: "T1" }],
    });
    expect(read?.nameMax).toBeGreaterThan(0);
    expect(read?.picks).toContainEqual({ id: "Faker", teamId: "T1", role: "mid", won: 24_800_000 });
    expect(read?.picks).toContainEqual({ id: "KT", teamId: "KT", role: "coach", won: 5_500_000 });
  });

  test("before the season is stored, and once every deadline has passed, there is nothing to pick for", async () => {
    const { t } = await world(season([], Date.now() - 30 * MS_PER_DAY));
    expect(await t.query(frontDoor, LCK)).toBeNull();
    expect(await t.query(frontDoor, { ...LCK, year: 2030 })).toBeNull();
  });
});
