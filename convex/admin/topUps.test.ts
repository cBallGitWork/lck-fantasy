import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { clear, clozer, delight, diable, hype, kellin, kingen, scout } from "../signIn/store.setup";
import { season, weekTransfers, world } from "../squads/weekStore.setup";
import { refusal } from "../refusal.setup";
import { asAdmin } from "./access.setup";

afterEach(() => vi.unstubAllEnvs());

const COMPETITION = { competition: "LCK" };

/** A manager who used gameweek 2's 3 free, so gameweek 3 opens with 1; the season's first two deadlines passed. */
async function topUpWorld() {
  const stored = await world(season([1, 1, 1, 1]));
  await stored.pass(1);
  await stored.confirm(2, [clear, kingen], [hype, diable], [delight, kellin]);
  await stored.pass(2);
  const freeIn = (gameweek: number) => stored.t.run(async (ctx) => (await weekTransfers(ctx, (await ctx.db.get(stored.entry))!, gameweek)).free);
  const admin = asAdmin(stored.t);
  return { ...stored, freeIn, admin, topUp: (gameweek: number) => admin.mutation(api.admin.topUps.topUp, { ...COMPETITION, gameweek }) };
}

describe("an admin top-up (spec/03, Top-ups)", () => {
  test("TR-015, TR-016, TR-435: week 3 topped up reads 3 free for a manager who carried 1, and 2 used leave 2 for week 4", async () => {
    const { freeIn, admin, topUp, confirm } = await topUpWorld();
    expect(await freeIn(3)).toBe(1);
    expect(await admin.query(api.admin.topUps.topUps, COMPETITION)).toMatchObject({ season: "LCK 2027", next: { gameweek: 3, toppedUp: false }, toppedUp: [] });
    await topUp(3);
    expect(await freeIn(3)).toBe(3);
    expect(await confirm(3, [clozer, scout], [diable, hype])).toMatchObject({ free: 3, hits: 0, hit: 0 });
    expect(await freeIn(4)).toBe(2);
    expect(await admin.query(api.admin.topUps.topUps, COMPETITION)).toMatchObject({ next: { gameweek: 3, toppedUp: true }, toppedUp: [3] });
  });

  test("a week whose deadline has passed, or one already topped up, is refused", async () => {
    const { topUp } = await topUpWorld();
    await expect(topUp(2)).rejects.toThrow("Gameweek 2's deadline has passed");
    await topUp(3);
    await expect(topUp(3)).rejects.toThrow("already topped up");
  });

  test("a manager who isn't an admin is refused", async () => {
    const { me } = await topUpWorld();
    expect(await refusal(me.mutation(api.admin.topUps.topUp, { ...COMPETITION, gameweek: 3 }))).toMatchObject({ rule: "notAdmin" });
  });
});
