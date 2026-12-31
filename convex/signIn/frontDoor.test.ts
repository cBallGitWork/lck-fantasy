import { afterEach, describe, expect, test, vi } from "vitest";
import { WON_PER_M } from "../../shared/money";
import { splitCountOf } from "../../shared/region";
import { MS_PER_DAY } from "../../shared/time";
import lckTeams from "../../data/lck/teams.json";
import { SIM_SETTING } from "../admin/clock";
import { api, internal } from "../_generated/api";
import { LCK } from "../world/season.fixture";
import { inKnockouts, season, world } from "./store.setup";

const frontDoor = api.signIn.frontDoor.frontDoor;

afterEach(() => vi.unstubAllEnvs());

describe("the front door reads the server (spec/09, Picking as a guest; Craig, 10 Dec 2026)", () => {
  test("a guest reads the players at the prices Save team buys at, the teams and the next deadline", async () => {
    // Faker rises to 24.8m from gameweek 2, the first deadline still to come.
    const data = season([{ team: "T1", role: "mid", handle: "Faker", won: 24_800_000 }]);
    const { t, t1 } = await world(data);
    const read = await t.query(frontDoor, LCK);
    expect(read).toMatchObject({
      split: "LCK Cup",
      gameweek: 2,
      deadline: Date.parse(data.gameweeks[1]!.deadline),
      rules: { budget: 100_000_000, squad: { teamCap: 2 } },
      teams: [{ id: t1, code: "T1" }],
    });
    expect(read?.nameMax).toBeGreaterThan(0);
    expect(read?.picks).toContainEqual({ id: "Faker", teamId: "T1", role: "mid", won: 24_800_000, name: "Faker" });
    expect(read?.picks).toContainEqual({ id: "KT", teamId: "KT", role: "coach", won: 5_500_000, name: "Score" });
  });

  test("the sim's clock goes with its deadline, for the page to count down by; the real site gives none", async () => {
    const { t } = await world();
    expect((await t.query(frontDoor, LCK))?.simNow).toBeNull();
    vi.stubEnv(SIM_SETTING, "true");
    const at = Date.now();
    await t.mutation(internal.admin.clock.startSimClock, { at });
    expect((await t.query(frontDoor, LCK))?.simNow).toBe(at);
  });

  test("a coach shows by his name that season, his team's code where the data names none", async () => {
    const { t } = await world({ ...season(), year: 2026 });
    const coach = (picks?: { role: string; id: string; name: string }[]) => picks?.find((pick) => pick.role === "coach" && pick.id === "KT")?.name;
    expect(coach((await t.query(frontDoor, { ...LCK, year: 2026 }))?.picks)).toBe("Score");
    expect(lckTeams.teams.filter((team) => !team.coaches["2026"])).toEqual([]);
    const later = await world({ ...season(), year: 2028 });
    expect(coach((await later.t.query(frontDoor, { ...LCK, year: 2028 }))?.picks)).toBe("KT");
  });

  test("the team cap is the first gameweek's stage's, so a knockout joiner may pick three from one team (spec/10, Knockouts)", async () => {
    const { t } = await world(inKnockouts(season()));
    expect((await t.query(frontDoor, LCK))?.rules.squad.teamCap).toBe(3);
  });

  test("the budget is the first gameweek's stage's, so a knockout joiner has ₩110m and a regular one ₩100m (spec/10, Knockouts)", async () => {
    const knockout = await world(inKnockouts(season()));
    expect((await knockout.t.query(frontDoor, LCK))?.rules.budget).toBe(110 * WON_PER_M);
    const regular = await world();
    expect((await regular.t.query(frontDoor, LCK))?.rules.budget).toBe(100 * WON_PER_M);
  });

  test("a renamed player is listed under his new name, his pick still the handle he was stored under (Craig, 8 Dec 2026, #685)", async () => {
    const { t } = await world();
    await t.run((ctx) => ctx.db.insert("players", { handle: "Clozer", oeId: "oe:player:clozer", name: "ClozerNew" }));
    const read = await t.query(frontDoor, LCK);
    expect(read?.picks.find((pick) => pick.id === "Clozer")).toMatchObject({ teamId: "BRO", role: "mid", name: "ClozerNew" });
  });

  test("a newcomer stored under a renamed player's old handle leaves the pick shown by that handle, never the renamed one's name", async () => {
    const { t } = await world();
    await t.run(async (ctx) => {
      await ctx.db.insert("players", { handle: "Clozer", oeId: "oe:player:clozer", name: "ClozerNew" });
      await ctx.db.insert("players", { handle: "Clozer", oeId: "oe:player:newcomer" });
    });
    const read = await t.query(frontDoor, LCK);
    expect(read?.picks.find((pick) => pick.id === "Clozer")).toMatchObject({ name: "Clozer" });
  });

  test("before the season is stored, and once every deadline has passed, there is nothing to pick for", async () => {
    const { t } = await world(season([], Date.now() - 30 * MS_PER_DAY));
    expect(await t.query(frontDoor, LCK)).toBeNull();
    expect(await t.query(frontDoor, { ...LCK, year: 2030 })).toBeNull();
  });

  test("it says when sign-up is by invite only, as in a closed test, so a visitor with no invite isn't shown picking (#1352)", async () => {
    const signUpOpen = async (open: boolean) => {
      const data = season();
      return (await (await world({ ...data, settings: { ...data.settings, signUpOpen: open } })).t.query(frontDoor, LCK))?.inviteOnly;
    };
    expect(await signUpOpen(true)).toBe(false);
    expect(await signUpOpen(false)).toBe(true);
  });
});

describe("why sign-up is shut, once every stored deadline has passed (#1224)", () => {
  const signUpShut = api.signIn.frontDoor.signUpShut;
  const passed = season([], Date.now() - 30 * MS_PER_DAY);

  test("while a deadline is still to come it is open", async () => {
    const { t } = await world();
    expect(await t.query(signUpShut, LCK)).toBeNull();
  });

  test("a three-split season with only split 1 stored, its last week not final, has weeks still to come", async () => {
    const { t } = await world({ ...passed, stages: [] });
    expect(splitCountOf(LCK.competition, LCK.year)).toBe(3);
    expect(await t.query(signUpShut, LCK)).toBe("weeks");
  });

  test("the last split with a stage still to load has weeks still to come (spec/10: the LEC's playoff weeks are added later)", async () => {
    const stage = { name: "Playoffs", split: 3, teamCap: 2, budget: passed.settings.budget, unlimitedTransfers: false };
    const { t } = await world({ ...passed, stages: [stage], gameweeks: passed.gameweeks.map((gameweek) => ({ ...gameweek, split: 3 })) });
    expect(await t.query(signUpShut, LCK)).toBe("weeks");
  });

  test("once the last split's weeks have all passed, or before the season is stored, it is shut for the season", async () => {
    const { t } = await world({ ...passed, stages: [], gameweeks: passed.gameweeks.map((gameweek) => ({ ...gameweek, split: 3 })) });
    expect(await t.query(signUpShut, LCK)).toBe("season");
    expect(await t.query(signUpShut, { ...LCK, year: 2030 })).toBe("season");
  });
});
