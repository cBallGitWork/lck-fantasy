// Save team in a split's last days (#1061): a newcomer joins a later split's first week only once its
// transfers open, as everyone else picks then (spec/03, Between the splits; spec/09; Craig, 29 Dec 2026).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";
import { api } from "../_generated/api";
import { refusal } from "../refusal.setup";
import type { SeasonFile } from "../world/season";
import { LCK, MADE_UP_2027, TWO_SPLITS } from "../world/season.fixture";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import type { SaveRefusal } from "./store";
import { season, stored, world } from "./store.setup";

const at = (ms: number) => new Date(ms).toISOString();
/** data/lck's 2027 window: Split 2's transfers open 14 days before its first deadline. */
const REOPEN_DAYS = 14;

/** Split 1's last deadline gone, `lastAgo` ms ago, and Split 2's first `ahead` ms from now, then a week on;
 *  gameweek 2 priced afresh, as a new split is (spec/02, Price moves). */
function lastDays(lastAgo: number, ahead: number, splits: [number, number] = [1, 2]): SeasonFile {
  const data = season(MADE_UP_2027.prices[0]!.picks);
  const now = Date.now();
  return {
    ...data,
    splits: TWO_SPLITS,
    gameweeks: [
      { number: 1, split: splits[0], deadline: at(now - lastAgo), state: "toCome" },
      { number: 2, split: splits[1], deadline: at(now + ahead), state: "toCome" },
      { number: 3, split: splits[1], deadline: at(now + ahead + 7 * MS_PER_DAY), state: "toCome" },
    ],
  };
}

/** Split 1 played as a closed test, a day over, and Split 2's first deadline 21 days off (spec/10, The road to launch). */
function afterTest(): SeasonFile {
  const data = lastDays(MS_PER_DAY, 21 * MS_PER_DAY);
  return { ...data, splits: [{ ...TWO_SPLITS[0]!, closedTest: true }, TWO_SPLITS[1]!] };
}

describe("Save team for a later split waits for its transfers (spec/03, Between the splits)", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test("a day before Split 2's window it is refused with the opening, and nothing is stored; at the opening it saves for Split 2's first week", async () => {
    const { t, save, as } = await world(lastDays(MS_PER_DAY, (REOPEN_DAYS + 1) * MS_PER_DAY));
    const refused = await refusal<SaveRefusal>(save());
    expect(refused).toMatchObject({ rule: "transfersLocked" });
    const { opensAt } = refused as { opensAt: number };
    expect(opensAt - Date.now()).toBeGreaterThan(MS_PER_DAY - 2 * MS_PER_HOUR);
    expect(await stored(t)).toEqual({ managers: [], entries: [], picks: [] });
    // The front door says when picking opens.
    expect(await as().query(api.signIn.frontDoor.frontDoor, LCK)).toMatchObject({ gameweek: 2, opensAt });

    vi.setSystemTime(opensAt);
    expect(await as().query(api.signIn.frontDoor.frontDoor, LCK)).toMatchObject({ gameweek: 2, opensAt: null });
    expect(await save()).toMatchObject({ firstGameweek: 2 });
  });

  test("after a closed test, Split 2 starts the season: 21 days before its first deadline the front door is open and a sign-up saves (#1214)", async () => {
    const { as, save } = await world(afterTest());
    expect(await as().query(api.signIn.frontDoor.frontDoor, LCK)).toMatchObject({ gameweek: 2, opensAt: null });
    expect(await save()).toMatchObject({ firstGameweek: 2 });
  });

  test("after a closed test, before launch opens sign-up, picking is shut till the break's date and Save team still asks for an invite (#1214, #1303)", async () => {
    const data = afterTest();
    const { as, save } = await world({ ...data, settings: { ...data.settings, signUpOpen: false } });
    const deadline = Date.parse(data.gameweeks[1]!.deadline);
    expect(await as().query(api.signIn.frontDoor.frontDoor, LCK)).toMatchObject({ gameweek: 2, opensAt: deadline - REOPEN_DAYS * MS_PER_DAY });
    expect(await refusal<SaveRefusal>(save())).toEqual({ rule: "closed" });
  });

  test("mid-split, the hour after a deadline included, a joiner still saves for the next week (spec/09, Joining late)", async () => {
    const { save } = await world(lastDays(MS_PER_HOUR / 2, 7 * MS_PER_DAY, [1, 1]));
    expect(await save()).toMatchObject({ firstGameweek: 2 });
  });

  test("before gameweek 1 a joiner saves for it", async () => {
    const { save } = await world(season([], Date.now() + MS_PER_DAY));
    expect(await save()).toMatchObject({ firstGameweek: 1 });
  });
});
