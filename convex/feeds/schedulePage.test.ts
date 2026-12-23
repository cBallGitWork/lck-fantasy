import { describe, expect, test } from "vitest";
import { LYON_GEN, SCHEDULE_LEAGUE, SCHEDULE_PAGE, lyonGenToCome as toCome, pageOf } from "./fixtures/schedule.fixture";
import { readSchedulePage } from "./schedulePage";

describe("reading lolesports.com's league page", () => {
  // spec/11-live-points.md:16-19: each game's feed id is read from lolesports.com's schedule pages.
  test("the saved LCK page gives each series' start and every game's feed id", () => {
    const series = readSchedulePage(SCHEDULE_PAGE, SCHEDULE_LEAGUE);
    expect(series.map((s) => s.games.length)).toEqual([1, 3, 3, 5]);
    const lyonGen = series.find((s) => s.matchId === LYON_GEN.matchId)!;
    expect(lyonGen).toEqual({
      matchId: LYON_GEN.matchId,
      teams: LYON_GEN.teams,
      startsAt: Date.UTC(2026, 9, 25, 22),
      wins: [1, 2],
      bestOf: 3,
      over: true,
      games: LYON_GEN.games.map((esportsGameId, i) => ({ esportsGameId, number: i + 1 })),
    });
    expect(series.every((s) => s.over)).toBe(true);
  });

  test("only the competition's league is read: in December the LCK page lists no LCK series", () => {
    expect(readSchedulePage(SCHEDULE_PAGE, "lck")).toEqual([]);
  });

  test("a series to come isn't over, and carries its games' ids before they start", () => {
    const [series] = readSchedulePage(pageOf(toCome()), SCHEDULE_LEAGUE);
    expect(series).toMatchObject({ over: false, games: [{ esportsGameId: LYON_GEN.games[0] }, {}, {}] });
  });

  test("a side whose team isn't settled has no code", () => {
    const undecided = toCome();
    undecided.matchTeams[1]!.code = "TBD";
    const noTeams = { ...toCome(), matchTeams: null };
    const teams = (event: unknown) => readSchedulePage(pageOf(event), SCHEDULE_LEAGUE)[0]!.teams;
    expect([teams(undecided), teams(noTeams)]).toEqual([[LYON_GEN.teams[0], null], [null, null]]);
  });

  // Craig, 2 Dec 2026 (#34): a series is over once won, or all its games are done.
  test("a series is over once a team has won it, or every game is played or not needed", () => {
    const won = toCome();
    (won.matchTeams[0] as { result: unknown }).result = { gameWins: 2, outcome: "win" };
    const done = toCome();
    for (const game of done.match.games) game.state = "completed";
    done.match.games[2]!.state = "unneeded";
    const inPlay = toCome();
    inPlay.match.games[0]!.state = "inProgress";
    const over = (event: unknown) => readSchedulePage(pageOf(event), SCHEDULE_LEAGUE)[0]!.over;
    expect([over(won), over(done), over(inPlay)]).toEqual([true, true, false]);
  });

  test("a page with no schedule data, or a series in another shape, says so", () => {
    expect(() => readSchedulePage("<html></html>", SCHEDULE_LEAGUE)).toThrow("the page holds no schedule data");
    const changed = toCome() as { match: unknown };
    changed.match = { games: "soon" };
    expect(() => readSchedulePage(pageOf(changed), SCHEDULE_LEAGUE)).toThrow(`series ${LYON_GEN.matchId} isn't in the shape the page was read in`);
  });
});
