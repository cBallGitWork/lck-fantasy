// The coach card off the server (#891), as src/server/card.test.ts has the player card.
import { describe, expect, test } from "vitest";
import { M, reads, series, START, STATS, stored, T1_COACH, WEEK } from "../../server/card.fixture";
import type { ShownWeek } from "../../server/liveWeek";
import type { ServerWeek } from "../../server/week";
import { coachCardOf } from "./server";

describe("the coach card off the server (#891)", () => {
  const card = coachCardOf(reads({ pick: T1_COACH, stored: [stored("s1", 1, "KT", 7, 10 * M, [])] }));

  test("his name is his own, and the series lines score by their values", () => {
    expect(card).toMatchObject({ team: "T1", name: "kkOma" });
    expect(card.news).toBeUndefined();
    expect(card.season).toMatchObject({ points: 8, place: 1, field: "1 coaches", games: 5 });
    expect(card.season.lines.find((line) => line.line === "Most drakes")).toEqual({ line: "Most drakes", total: 2, points: 2 });
    expect(card.season.lines.filter((line) => line.series)).toEqual([
      { line: "Series win", total: 1, points: 3, series: true },
      { line: "Series loss", total: 1, points: -1, series: true },
    ]);
  });

  test("his legal name is his region's file's, and none where it has none (spec/12, Header)", () => {
    expect(coachCardOf(reads({ pick: { ...T1_COACH, name: "Roach" } })).legalName).toBe("Kim Kang-hee");
    expect(card).not.toHaveProperty("legalName");
  });

  test("the week's transfers in and out, as a player's (spec/12, Header)", () => {
    expect(card.transfers).toBeUndefined();
    expect(coachCardOf(reads({ pick: T1_COACH, transfers: { in: 310, out: 95 } })).transfers).toEqual({ in: 310, out: 95 });
  });

  test("his news line, as a player's (spec/12, News)", () => {
    expect(coachCardOf(reads({ pick: T1_COACH, news: [{ key: "coach:T1", pick: T1_COACH, line: "Out for Wednesday's series" }] })).news).toBe("Out for Wednesday's series");
  });

  test("History shows the series being played, tagged Live; a coach's games are his team's", () => {
    expect(card.history?.rows.map(({ id, games, live }) => ({ id, games, live }))).toEqual([
      { id: "s3", games: 1, live: true },
      { id: "s1", games: 2, live: undefined },
    ]);
  });

  test("This week's games keep their own numbers in the series (#1082)", () => {
    const [series] = WEEK.series;
    const [played] = series!.picks;
    const games = [2, 3].map((game) => ({ ...played!.games[0]!, game, player: undefined }));
    const { week } = coachCardOf(reads({ pick: T1_COACH, week: { ...WEEK, series: [{ ...series!, picks: [{ ...played!, key: "coach:T1", games }] }] } }));
    expect(week?.series[0]).toMatchObject({ games: [{ game: 2 }, { game: 3 }] });
  });

  test("a season of one forfeit: its points and series show, with 0 games in the head and in History (#1079)", () => {
    const stats = { ...STATS, weeks: [{ gameweek: 1, picks: [{ key: "coach:T1", games: 0, series: 1, seriesWon: 1, points: 3, lines: {}, linePoints: {} }] }] };
    const forfeit = coachCardOf(reads({ pick: T1_COACH, stats, stored: [{ ...stored("s1", 1, "KT", 3, 10 * M, []), started: false }] }));
    expect(forfeit.season).toMatchObject({ points: 3, place: 1, games: 0 });
    expect(forfeit.history?.rows.find(({ id }) => id === "s1")).toMatchObject({ score: [2, 0], games: 0, points: 3 });
    // Not stored yet, it has none either.
    const open = series("s1", 1, START, ["T1", "KT"], [2, 0]);
    const week = { ...WEEK, series: [{ ...WEEK.series[0]!, id: open.id, teams: open.teams, score: [2, 0], state: "notFinal", live: undefined, picks: [{ key: "coach:T1", team: "T1", points: 3, coachResult: 3, games: [] }] }] } as unknown as ShownWeek;
    expect(coachCardOf(reads({ pick: T1_COACH, week })).history?.rows).toMatchObject([{ id: "s1", games: 0, points: 3 }]);
  });

  test("Roster: his team's players, yours marked, one with no games yet with no points", () => {
    const mine = { sells: [{ id: "Zeus", teamId: "T1", role: "top", won: 10 * M }], squad: { starters: [], bench: [] } } as unknown as ServerWeek;
    expect(coachCardOf(reads({ pick: T1_COACH, mine })).roster).toEqual([
      { id: "zeus", role: "top", name: "Zeus", priceM: 10, points: 5, ownedPct: 20, mine: true },
      { id: "faker", role: "mid", name: "Faker", priceM: 18.5, points: 21, ownedPct: 40 },
    ]);
  });
});
