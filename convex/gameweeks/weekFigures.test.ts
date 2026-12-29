import { describe, expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { pickKey } from "../squads/squad";
import { LCK_2027, pickOfPrice } from "../world/season";
import { BENCH_BOOST, LCK } from "../world/season.fixture";
import { patchGameweek } from "./gameweek.setup";
import { perfectScore } from "./perfectScore";
import { ENTRIES_PER_PAGE } from "./pointsStore";
import { BRO_SQUAD, T1_SQUAD, world, type Row } from "./pointsStore.fixture";
import { addTallies, keepFigures, type TallyPage, type WeekFigures } from "./weekFigures";

type World = Awaited<ReturnType<typeof world>>;

const buffNamed = (effect: string) => LCK_2027.settings.buffs.find((buff) => buff.effect === effect)!.name;
const DOUBLE_CAPTAIN = buffNamed("doubleCaptain");

const key = (team: string, role: string, handle?: string) => pickKey(pickOfPrice({ team, role: role as "mid", handle }));

const read = ({ t }: World) => t.query(api.gameweeks.weekFigures.weekFigures, { ...LCK, gameweek: 1 });

/** Gameweek 1's figures as the finishing job keeps them with every page's points, then read as a page does. */
async function figures(w: World): Promise<WeekFigures> {
  const { t, season } = w;
  const pages: TallyPage[] = [];
  for (let cursor: string | null = null, done = false; !done; ) {
    const page: TallyPage = await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek: 1, cursor });
    pages.push(page);
    cursor = page.continueCursor;
    done = page.isDone;
  }
  await t.run((ctx) => keepFigures(ctx, { season, gameweek: 1 }, addTallies(pages), true));
  return (await read(w))!;
}

const pickOf = (week: WeekFigures, wanted: string) => week.picks.find((pick) => pick.key === wanted);

describe("a gameweek's figures over every manager (#758)", () => {
  test("the Average, the average Captain, and the Highest with whose team it is; a late joiner is left out", async () => {
    const w = await world();
    const ace = await w.entry("Ace", BRO_SQUAD);
    await w.entry("Bea", T1_SQUAD);
    await w.entry("Cal", BRO_SQUAD, 2);
    // Ace 48 and Bea 0: 24. Captains: Clozer's 6 ×1.5 is 9, Faker played no game, 0: 4.
    expect(await figures(w)).toMatchObject({ managers: 2, average: 24, captain: 4, highest: { points: 48, team: { entry: ace, teamName: "Ace" } } });
  });

  test("each pick's points, effective ownership with the Captain's ×1.5, and how many have him counting, without it", async () => {
    const w = await world();
    await w.entry("Ace", BRO_SQUAD);
    await w.entry("Bea", T1_SQUAD);
    const week = await figures(w);
    expect(pickOf(week, key("BRO", "mid", "Clozer"))).toMatchObject({ points: 6, effectiveOwnership: 0.75, counting: 1 });
    expect(pickOf(week, key("BRO", "coach"))).toMatchObject({ effectiveOwnership: 0.5, counting: 1 });
    // On the bench, he counts for nobody: he is here for his points, as a Killer may be anyone who scored.
    expect(pickOf(week, key("KRX", "top", "Rich"))).toEqual({ key: key("KRX", "top", "Rich"), points: 4, effectiveOwnership: 0, counting: 0 });
    // Nobody has KRX's coach at all.
    expect(pickOf(week, key("KRX", "coach"))).toMatchObject({ effectiveOwnership: 0, counting: 0 });
  });

  test("Bench Boost's bench counts, and Double Captain's two weigh 2 each", async () => {
    const w = await world();
    await w.entry("Ace", BRO_SQUAD, 1, BENCH_BOOST.name);
    await w.entry("Bea", BRO_SQUAD.map((row): Row => (row[3] === "Hype" ? ["bot", "BRO", "bot", "Hype", true] : row)), 1, DOUBLE_CAPTAIN);
    const week = await figures(w);
    expect(pickOf(week, key("KRX", "top", "Rich"))).toMatchObject({ effectiveOwnership: 0.5, counting: 1 });
    expect(pickOf(week, key("BRO", "bot", "Hype"))).toMatchObject({ effectiveOwnership: 1.5, counting: 2 });
  });

  test("the Series line's Average is one sum over the series' picks: points × counting, over the managers", async () => {
    const w = await world();
    await w.entry("Ace", BRO_SQUAD, 1, BENCH_BOOST.name);
    // T1's Doran has no game, so Rich is subbed on for him.
    await w.entry("Bea", BRO_SQUAD.map((row): Row => (row[0] === "top" ? ["top", "T1", "top", "Doran"] : row)));
    await w.entry("Cal", T1_SQUAD);
    const week = await figures(w);
    const total = week.picks.reduce((sum, { points, counting }) => sum + points * counting, 0);
    const line = await w.t.action(internal.gameweeks.pointsStore.seriesLineOf, { season: w.season, series: w.series });
    expect(line.average).toBeGreaterThan(0);
    expect(Math.floor(total / week.managers)).toBe(line.average);
  });

  test("the Perfect score: the best of everyone priced, whether or not anyone picked them, the cap on; a week kept before there was one reads null", async () => {
    const w = await world();
    await w.entry("Bea", T1_SQUAD);
    const week = await figures(w);
    // Two a team: KRX's coach 10 and Ucal 9, the Captain's 13; BRO's Morgan 8 and Hype 8; then Andil's 4 for NS, and two who scored nothing.
    expect(week).toMatchObject({ highest: { points: 0 }, perfect: 43 });
    await w.t.run(async (ctx) => {
      const row = (await ctx.db.query("weekFigures").first())!;
      await ctx.db.patch(row._id, { perfect: undefined });
    });
    expect((await read(w))!.perfect).toBeNull();
  });

  test("the Perfect score is under its stage's team cap: two from a team in the groups, three in the knockouts (spec/10)", async () => {
    const perfectIn = async (stage: string) => {
      const w = await world();
      await patchGameweek(w.t, w.season, 1, { stage });
      return (await figures(w)).perfect;
    };
    expect(await perfectIn("Groups")).toBe(43);
    // Three a team: KRX's coach 10, Ucal 9 as Captain 13 and LazyFeel 6 at flex; BRO's Morgan 8, Hype 8 and HamBak 5; then NS's Andil 4.
    expect(await perfectIn("Playoffs")).toBe(54);
  });

  test("the Perfect score's rules, worked on the week's points, give the stored one, the stage's cap on; none before the week's figures are in (#1066)", async () => {
    const w = await world();
    await patchGameweek(w.t, w.season, 1, { stage: "Playoffs" });
    const rulesOf = () => w.t.query(api.gameweeks.weekFigures.perfectRules, { ...LCK, gameweek: 1 });
    expect(await rulesOf()).toBeNull();
    const week = await figures(w);
    const rules = (await rulesOf())!;
    expect(rules).toMatchObject({ squad: { teamCap: 3 }, captainMultiplier: 1.5 });
    expect(perfectScore(rules.roster, new Map(week.picks.map((pick) => [pick.key, pick.points])), rules.squad, rules.captainMultiplier)).toBe(54);
  });

  test("past one page of managers, every page counts; the Highest, level, is whose team was made first", async () => {
    const w = await world();
    const first = await w.entry("First", BRO_SQUAD);
    for (let i = 1; i < ENTRIES_PER_PAGE; i++) await w.entry(`Manager ${i}`, T1_SQUAD);
    await w.entry("Last", BRO_SQUAD);
    const week = await figures(w);
    expect(week).toMatchObject({ managers: ENTRIES_PER_PAGE + 1, average: Math.floor((2 * 48) / (ENTRIES_PER_PAGE + 1)), highest: { points: 48, team: { entry: first } } });
    expect(pickOf(week, key("BRO", "mid", "Clozer"))).toMatchObject({ points: 6, counting: 2 });
  });

  test("before anyone has scored, ownership alone: no Average, average Captain, Highest or Perfect score", async () => {
    const w = await world();
    await w.entry("Ace", BRO_SQUAD);
    const page = await w.t.query(internal.gameweeks.weekFigures.tallyPage, { season: w.season, gameweek: 1, paginationOpts: { cursor: null, numItems: ENTRIES_PER_PAGE } });
    await w.t.mutation(internal.gameweeks.weekFigures.storeFigures, { season: w.season, gameweek: 1, tally: page.tally });
    const week = (await read(w))!;
    expect(week).toMatchObject({ managers: 1, average: null, captain: null, highest: null, perfect: null });
    expect(pickOf(week, key("BRO", "mid", "Clozer"))).toMatchObject({ effectiveOwnership: 1.5 });
    // His games are stored, and give nothing away.
    expect(week.picks.every((pick) => pick.points === 0)).toBe(true);
  });

  test("with no managers there is nobody to average; a week with none kept is null", async () => {
    const w = await world();
    expect(await read(w)).toBeNull();
    expect(await figures(w)).toMatchObject({ managers: 0, average: null, captain: null, highest: null });
  });

  test("the Highest whose team has since gone keeps its points", async () => {
    const w = await world();
    const ace: Id<"entries"> = await w.entry("Ace", BRO_SQUAD);
    await figures(w);
    await w.t.run((ctx) => ctx.db.delete(ace));
    expect((await read(w))!.highest).toEqual({ points: 48, team: null });
  });
});
