import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { MS_PER_HOUR } from "../../shared/time";
import schema from "../schema";
import { modules } from "../test.setup";
import { refusal } from "../refusal.setup";
import { LCK_2027 } from "../world/season";
import { as as leagueAs, entryOf, make, store, world as leagueWorld } from "../leagues/store.setup";
import { world as weekWorld, SQUAD as WEEK_SQUAD, faker, zeus, clear } from "../squads/weekStore.setup";
import { world as signUpWorld } from "./store.setup";
import { countWrite, retryAt, type WriteLimits } from "./writeLimits";
import { setWriteLimit } from "./writeLimits.setup";

const HOUR = { count: 2, perHours: 1 };
const LIMITS: WriteLimits = { saves: HOUR, transfers: HOUR, leagues: HOUR, newTeams: { count: 1, perHours: 24 } };
const AT = Date.UTC(2027, 0, 15, 12);

describe("how often one account may write (#617)", () => {
  test("data/lck holds Craig's four limits (8 Dec 2026)", () => {
    expect(LCK_2027.settings.writeLimits).toEqual({
      saves: { count: 30, perHours: 1 },
      transfers: { count: 20, perHours: 1 },
      leagues: { count: 10, perHours: 1 },
      newTeams: { count: 3, perHours: 24 },
    });
  });

  test("the next write waits until the oldest in the window is a window old", () => {
    expect(retryAt([], HOUR)).toBeNull();
    expect(retryAt([AT], HOUR)).toBeNull();
    expect(retryAt([AT, AT + 10], HOUR)).toBe(AT + MS_PER_HOUR);
    expect(retryAt([AT, AT + 10, AT + 20], HOUR)).toBe(AT + 10 + MS_PER_HOUR);
  });

  test("the limit refuses, a refused write isn't counted, and the window moves on", async () => {
    const t = convexTest(schema, modules);
    const write = (at: number, account = "craig", kind: keyof WriteLimits = "saves") => t.run((ctx) => countWrite(ctx, account, kind, LIMITS, at));
    await write(AT);
    await write(AT + 1);
    expect(await refusal(write(AT + 2))).toEqual({ rule: "tooManyWrites", kind: "saves", retryAt: AT + MS_PER_HOUR });
    // Another account and another kind count apart.
    await write(AT + 2, "sam");
    await write(AT + 2, "craig", "leagues");
    // An hour after the first, one more fits, and the writes older than the window are gone.
    await write(AT + MS_PER_HOUR);
    expect(await refusal(write(AT + MS_PER_HOUR))).toMatchObject({ retryAt: AT + 1 + MS_PER_HOUR });
    const left = await t.run((ctx) => ctx.db.query("accountWrites").collect());
    expect(left.filter((row) => row.account === "craig" && row.kind === "saves").map((row) => row.at)).toEqual([AT + 1, AT + MS_PER_HOUR]);
  });
});

// Each manager write counts towards its kind: with that kind's limit at 0, the write is refused.
describe("every manager write has a limit (#617)", () => {
  const shut = { count: 0, perHours: 1 };
  const tooMany = (kind: string) => ({ rule: "tooManyWrites", kind });

  test("Save team counts as a new team", async () => {
    const { t, save } = await signUpWorld();
    await setWriteLimit(t, "newTeams", shut);
    expect(await refusal(save())).toMatchObject(tooMany("newTeams"));
  });

  test("Pick Team's Save and a buff count as saves; a confirm and an undo as transfers", async () => {
    const { t, lineup, buff, confirm, undo } = await weekWorld();
    await setWriteLimit(t, "saves", shut);
    expect(await refusal(lineup(1, WEEK_SQUAD, faker.id))).toMatchObject(tooMany("saves"));
    expect(await refusal(buff(1, "Bench Boost"))).toMatchObject(tooMany("saves"));
    await setWriteLimit(t, "transfers", shut);
    expect(await refusal(confirm(1, [zeus, clear]))).toMatchObject(tooMany("transfers"));
    expect(await refusal(undo(1, 1))).toMatchObject(tooMany("transfers"));
  });

  test("making and joining a league count as league writes; favourite team as a save", async () => {
    const { t, t1, gen } = await leagueWorld();
    const craig = await entryOf(t, "Faker Fan", "GB", t1);
    const { code } = await make(t, craig);
    await setWriteLimit(t, "leagues", shut);
    expect(await refusal(make(t, craig))).toMatchObject(tooMany("leagues"));
    const sam = await entryOf(t, "Sam's Squad", "GB", t1);
    expect(await refusal((await leagueAs(t, sam)).mutation(store.joinPrivateLeague, { entry: sam, code }))).toMatchObject(tooMany("leagues"));
    await setWriteLimit(t, "saves", shut);
    expect(await refusal((await leagueAs(t, sam)).mutation(store.changeFavouriteTeam, { entry: sam, team: gen }))).toMatchObject(tooMany("saves"));
  });
});
