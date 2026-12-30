// Stats' counts as stored with a gameweek's points, and the season read back (spec/12, Stats).
import { describe, expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import { sum } from "../../shared/sum";
import { LCK } from "../world/season.fixture";
import { OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { MS_PER_DAY } from "../../shared/time";
import { patchGameweek } from "./gameweek.setup";
import { BRO_SQUAD, loadSecondSeries, SQUAD_PRICE, T1_SQUAD, world } from "./pointsStore.fixture";
import { addStats } from "./weekStats";
import { storeMarkets } from "../world/markets";

/** `world` with two managers, one on BRION and one on T1. */
async function managed() {
  const w = await world();
  const { t, season, entry } = w;
  await entry("Ace", BRO_SQUAD);
  await entry("Bea", T1_SQUAD);
  const store = async (gameweek = 1) => {
    const { tally } = await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek, cursor: null });
    await t.mutation(internal.gameweeks.finishWeek.endWeek, { season, gameweek, counted: [], last: false, tally });
  };
  const read = async () => (await t.query(api.gameweeks.weekStats.seasonStats, LCK))!;
  const pick = async (id: string) => (await read()).picks.find((one) => one.id === id)!;
  return { ...w, store, read, pick };
}

describe("a season's stats", () => {
  test("each pick's counts are his stored games', his points his gameweek's", async () => {
    const { t, store, read } = await managed();
    await store();
    const { weeks } = await read();
    expect(weeks.map(({ gameweek }) => gameweek)).toEqual([1]);
    const stored = await t.run(async (ctx) => {
      const clozer = (await ctx.db.query("players").withIndex("by_handle", (q) => q.eq("handle", "Clozer")).unique())!;
      return { stats: await ctx.db.query("gameStats").withIndex("by_player", (q) => q.eq("player", clozer._id)).collect(), games: await ctx.db.query("games").collect(), bro: (await ctx.db.query("teams").collect()).find((team) => team.name.includes("BRION"))! };
    });
    const clozer = weeks[0]!.picks.find((pick) => pick.key === "player:Clozer")!;
    const figures = await t.query(api.gameweeks.weekFigures.weekFigures, { ...LCK, gameweek: 1 });
    expect(clozer).toMatchObject({ games: stored.stats.length, series: 1, points: figures!.picks.find((pick) => pick.key === "player:Clozer")!.points });
    for (const line of ["kills", "deaths", "assists"] as const) expect([line, clozer.lines[line]]).toEqual([line, sum(stored.stats.map((game) => game[line]))]);
    expect(clozer.lines.firstBlood ?? 0).toBe(stored.stats.filter((game) => game.firstBlood).length);

    const coach = weeks[0]!.picks.find((pick) => pick.key === "coach:BRO")!;
    const sides = stored.games.map((game) => (game.blue.team === stored.bro._id ? [game.blue, game.red] : [game.red, game.blue]));
    // BRION lost it (myPoints.test.ts).
    expect(coach).toMatchObject({ games: stored.games.length, series: 1, seriesWon: 0 });
    expect(coach.lines.firstTower ?? 0).toBe(sides.filter(([ours]) => ours!.firstTower).length);
    expect(coach.lines.drakes ?? 0).toBe(sides.filter(([ours, theirs]) => ours!.drakes > theirs!.drakes).length);
  });

  test("each line's points are his counted games' alone, so they add up to his points; a coach's with his series loss (#1021)", async () => {
    const { t, season, store, read } = await managed();
    await store();
    const { coachSeriesLoss } = (await t.run((ctx) => ctx.db.get(season)))!.settings.scoring.series;
    const [week] = (await read()).weeks;
    const of = (key: string) => week!.picks.find((pick) => pick.key === key)!;
    const clozer = of("player:Clozer");
    expect(Object.keys(clozer.linePoints!).length).toBeGreaterThan(0);
    expect(sum(Object.values(clozer.linePoints!))).toBe(clozer.points);
    // BRION lost it: −1 for the series loss, on no line.
    const coach = of("coach:BRO");
    expect(sum(Object.values(coach.linePoints!)) + coachSeriesLoss).toBe(coach.points);
  });

  test("a forfeit alone in the week is its coaches' series won and lost, and no row for the players who sat out (#1079)", async () => {
    const { t, store, read } = await managed();
    await t.run(async (ctx) => {
      // The week's one series given to its first team, with no game played.
      const { teams, _id } = (await ctx.db.query("series").first())!;
      for (const table of ["gameStats", "games"] as const) for (const row of await ctx.db.query(table).collect()) await ctx.db.delete(row._id);
      await ctx.db.delete(_id);
      const at = OE_GAME_1.startedAt;
      await ctx.db.insert("series", { forfeitAt: at, startedAt: at, teams, score: [2, 0], endedAt: at, settledStatsIn: true, waiting: [] });
    });
    await store();
    const { weeks } = await read();
    expect(weeks).toHaveLength(1);
    expect(weeks[0]!.picks.map(({ key, games, series, seriesWon, points }) => ({ key, games, series, seriesWon, points })).sort((a, b) => b.points - a.points)).toEqual([
      { key: expect.stringMatching(/^coach:/), games: 0, series: 1, seriesWon: 1, points: 3 },
      { key: expect.stringMatching(/^coach:/), games: 0, series: 1, seriesWon: 0, points: -1 },
    ]);
  });

  test("a series stored level is in nobody's season, so it is no coach's loss (#1079)", async () => {
    const { t, store, read } = await managed();
    await t.run(async (ctx) => ctx.db.patch((await ctx.db.query("series").first())!._id, { score: [1, 1] }));
    await store();
    expect((await read()).weeks).toEqual([]);
  });

  test("owned is the share of managers holding him, none before a deadline; form his points per series", async () => {
    const { store, read, pick } = await managed();
    expect(await pick("Clozer")).toMatchObject({ won: SQUAD_PRICE, owned: null, form: 0, move: 0 });
    expect((await read()).weeks).toEqual([]);
    await store();
    const { weeks } = await read();
    // Rich is on Ace's bench: held all the same.
    for (const id of ["Clozer", "Rich", "Faker"]) expect([id, (await pick(id)).owned]).toEqual([id, 0.5]);
    expect((await pick("Clozer")).form).toBe(weeks[0]!.picks.find((one) => one.key === "player:Clozer")!.points);
    expect(await pick("Faker")).toMatchObject({ form: 0 });
  });

  // #678: what the pick-a-team list and Transfers show as each one's Points and Owned %.
  test("three squads and two series: his season points are both series', his owned the share of the three holding him", async () => {
    const { t, season, entry, store, read, pick } = await managed();
    // The week not final yet, so its Sunday series loads, and next week's deadline after it.
    await patchGameweek(t, season, 1, { state: "toCome" });
    await patchGameweek(t, season, 2, { state: "toCome", deadline: OE_GAME_1.startedAt + 7 * MS_PER_DAY });
    await loadSecondSeries(t, 4 * MS_PER_DAY);
    await entry("Cal", BRO_SQUAD);
    await store();
    const series = await t.run((ctx) => ctx.db.query("seriesPoints").collect()).then((rows) => rows.filter((row) => row.key === "player:Clozer"));
    expect(series).toHaveLength(2);
    const counted = (await read()).weeks.flatMap((week) => week.picks).filter((one) => one.key === "player:Clozer");
    expect([sum(counted.map((one) => one.series)), sum(counted.map((one) => one.points))]).toEqual([2, sum(series.map((row) => row.points))]);
    expect([(await pick("Clozer")).owned, (await pick("Faker")).owned, (await pick("Chovy")).owned]).toEqual([2 / 3, 1 / 3, 0]);
  });

  test("stored again, a week's counts are replaced, not added; a week with no game yet is no span but its owners count", async () => {
    const { store, read, pick } = await managed();
    await store();
    const once = await read();
    await store();
    expect(await read()).toEqual(once);
    await store(2);
    expect((await read()).weeks).toEqual(once.weeks);
    expect(await pick("Clozer")).toMatchObject({ owned: 0.5, form: once.picks.find((one) => one.id === "Clozer")!.form });
  });

  test("a price's move is its last weekly one, and none after a price set another way", async () => {
    const { t, season, pick } = await managed();
    const price = (fromGameweek: number, won: number, setBy?: "move") =>
      t.run(async (ctx) => {
        await ctx.db.insert("prices", { season, fromGameweek, team: "BRO", role: "mid", handle: "Clozer", won, setBy });
        await storeMarkets(ctx, season);
      });
    await price(2, SQUAD_PRICE - 200_000, "move");
    const { number } = (await t.run((ctx) => ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).order("desc").first()))!;
    // Every deadline passed: the last gameweek's prices are the ones shown.
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("gameweeks").collect()) await ctx.db.patch(row._id, { deadline: row.number });
    });
    expect(await pick("Clozer")).toMatchObject({ won: SQUAD_PRICE - 200_000, move: -200_000 });
    await price(number, SQUAD_PRICE);
    expect(await pick("Clozer")).toMatchObject({ won: SQUAD_PRICE, move: 0 });
  });

  test("none for a season that isn't stored", async () => {
    const { t } = await world();
    expect(await t.query(api.gameweeks.weekStats.seasonStats, { ...LCK, year: 1999 })).toBeNull();
  });
});

describe("a pick's season by series (#887)", () => {
  const seriesOf = (t: Awaited<ReturnType<typeof managed>>["t"], key: string) => t.query(api.gameweeks.weekStats.seasonSeries, { ...LCK, key });

  test("each pick's series keeps his points, the opponent, whether he started and his champions", async () => {
    const { t, series, store } = await managed();
    expect(await seriesOf(t, "player:Clozer")).toEqual([]);
    await store();
    const lineups = await t.run(async (ctx) => {
      const clozer = (await ctx.db.query("players").withIndex("by_handle", (q) => q.eq("handle", "Clozer")).unique())!;
      const games = (await ctx.db.query("games").collect()).sort((a, b) => a.gameNumber - b.gameNumber);
      return Promise.all(games.map(async (game) => (await ctx.db.query("gameLineups").withIndex("by_game", (q) => q.eq("game", game._id)).collect()).find((row) => row.player === clozer._id)!.champion));
    });
    const figures = (await t.query(api.gameweeks.weekFigures.weekFigures, { ...LCK, gameweek: 1 }))!;
    const pointsOf = (key: string) => figures.picks.find((pick) => pick.key === key)!.points;
    const [clozer] = (await seriesOf(t, "player:Clozer"))!;
    expect(clozer).toMatchObject({ gameweek: 1, series, opponent: "KRX", started: true, champions: lineups, points: pointsOf("player:Clozer") });
    // His price that week, as the season's prices hold it.
    const price = await t.run(async (ctx) => (await ctx.db.query("prices").collect()).find((row) => row.handle === "Clozer" && row.fromGameweek <= 1)!.won);
    expect(clozer!.won).toBe(price);
    expect(await seriesOf(t, "coach:BRO")).toEqual([expect.objectContaining({ opponent: "KRX", started: true, champions: [], points: pointsOf("coach:BRO") })]);
    // T1 didn't play.
    expect(await seriesOf(t, "player:Faker")).toEqual([]);
    // A player on either roster who played none of it has the series too, with nothing, the other team his opponent.
    const benched = await t.run(async (ctx) => {
      const teamOf = new Map((await ctx.db.query("prices").collect()).map((row) => [`player:${row.handle}`, row.team]));
      return (await ctx.db.query("seriesPoints").collect()).filter((row) => !row.started).map((row) => ({ ...row, team: teamOf.get(row.key) }));
    });
    expect(benched.length).toBeGreaterThan(0);
    for (const row of benched) expect(row).toMatchObject({ champions: [], points: 0, opponent: row.team === "BRO" ? "KRX" : "BRO" });
  });

  test("a player's series keeps each game's points and result and his K/D/A over it; a coach's and a benched player's none (#1021)", async () => {
    const { t, store } = await managed();
    await store();
    const games = await t.run(async (ctx) => {
      const clozer = (await ctx.db.query("players").withIndex("by_handle", (q) => q.eq("handle", "Clozer")).unique())!;
      const rows = await ctx.db.query("gameStats").withIndex("by_player", (q) => q.eq("player", clozer._id)).collect();
      return Promise.all(rows.map(async (row) => ({ ...row, gameNumber: (await ctx.db.get(row.game))!.gameNumber }))).then((all) => all.sort((a, b) => a.gameNumber - b.gameNumber));
    });
    const [clozer] = (await seriesOf(t, "player:Clozer"))!;
    expect(clozer!.gamePoints).toHaveLength(clozer!.champions.length);
    expect(clozer!.gamesWon).toHaveLength(clozer!.champions.length);
    expect(clozer!.kda).toEqual([sum(games.map((one) => one.kills)), sum(games.map((one) => one.deaths)), sum(games.map((one) => one.assists))]);
    // The best 2 games count.
    expect(clozer!.points).toBe(sum([...clozer!.gamePoints!].sort((a, b) => b - a).slice(0, 2)));
    const [coach] = (await seriesOf(t, "coach:BRO"))!;
    expect([coach!.gamePoints, coach!.gamesWon, coach!.kda]).toEqual([undefined, undefined, undefined]);
    const benched = await t.run(async (ctx) => (await ctx.db.query("seriesPoints").collect()).filter((row) => !row.started && row.key.startsWith("player:")));
    for (const row of benched) expect([row.gamePoints, row.kda]).toEqual([undefined, undefined]);
  });

  test("a series stored before its game figures were gets them filled in, as storing it would have (#1021)", async () => {
    const { t, store } = await managed();
    await store();
    const before = await seriesOf(t, "player:Clozer");
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("seriesPoints").collect()) await ctx.db.patch(row._id, { gamePoints: undefined, gamesWon: undefined, kda: undefined });
    });
    await t.action(internal.gameweeks.weekStats.fillSeriesPoints, {});
    expect(await seriesOf(t, "player:Clozer")).toEqual(before);
  });

  test("a corrected series replaces its figures; stored again unchanged, nothing is written", async () => {
    const { t, store } = await managed();
    await store();
    const before = (await seriesOf(t, "player:Clozer"))!;
    const ids = await t.run(async (ctx) => (await ctx.db.query("seriesPoints").collect()).map((row) => [row._id, row._creationTime]));
    await store();
    expect(await t.run(async (ctx) => (await ctx.db.query("seriesPoints").collect()).map((row) => [row._id, row._creationTime]))).toEqual(ids);
    await t.run(async (ctx) => {
      const clozer = (await ctx.db.query("players").withIndex("by_handle", (q) => q.eq("handle", "Clozer")).unique())!;
      for (const row of await ctx.db.query("gameStats").withIndex("by_player", (q) => q.eq("player", clozer._id)).collect()) await ctx.db.patch(row._id, { kills: row.kills + 5 });
    });
    await store();
    const after = (await seriesOf(t, "player:Clozer"))!;
    expect(after).toHaveLength(1);
    expect(after[0]!.points).toBeGreaterThan(before[0]!.points);
    expect(after[0]!.points).toBe((await t.query(api.gameweeks.weekFigures.weekFigures, { ...LCK, gameweek: 1 }))!.picks.find((pick) => pick.key === "player:Clozer")!.points);
  });

  test("a week stored before series points were is filled in once, as storing it would have", async () => {
    const { t, store } = await managed();
    await store();
    const rows = () => t.run(async (ctx) => (await ctx.db.query("seriesPoints").collect()).map((row) => ({ ...row, _id: undefined, _creationTime: undefined })));
    const stored = await rows();
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("seriesPoints").collect()) await ctx.db.delete(row._id);
    });
    expect(await t.action(internal.gameweeks.weekStats.fillSeriesPoints, {})).toBe(1);
    expect(await rows()).toEqual(stored);
  });

  test("a week stored before line points were gets them filled in, as storing it would have (#1021)", async () => {
    const { t, store, read } = await managed();
    await store();
    const stored = await read();
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("weekStats").collect()) await ctx.db.patch(row._id, { picks: row.picks.map((pick) => ({ ...pick, linePoints: undefined })) });
    });
    expect((await read()).weeks[0]!.picks.every((pick) => pick.linePoints === undefined)).toBe(true);
    await t.action(internal.gameweeks.weekStats.fillSeriesPoints, {});
    expect(await read()).toEqual(stored);
  });

  test("none for a season that isn't stored", async () => {
    const { t } = await world();
    expect(await t.query(api.gameweeks.weekStats.seasonSeries, { ...LCK, year: 1999, key: "player:Faker" })).toBeNull();
  });
});

test("pages of managers add up their owners, and keep the last page's games", () => {
  const row = (owners: number, games: number) => ({ key: "player:Faker", owners, games, series: 1, points: games, lines: { kills: games } });
  expect(addStats([[row(3, 1), { ...row(1, 0), key: "player:Zeus", series: 0, lines: {} }], [row(2, 2)]])).toEqual([row(5, 2), { key: "player:Zeus", owners: 1, games: 0, series: 0, points: 0, lines: {} }]);
});
