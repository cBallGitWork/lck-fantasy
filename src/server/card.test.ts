import { describe, expect, test } from "vitest";
import { coachCardOf } from "../screens/coach-card/server";
import { captainWeekOf, playerCardOf } from "../screens/player-card/server";
import { FIGURES, GAMES, MY_WEEK } from "../testing/playedWeek";
import { headOf, pickAt, placeIn } from "./card";
import { BDD, CHOVY, FAKER, firstWeekWithoutLinePoints, M, reads, SCHEDULE, STATS, stored, T1_COACH, WEEK, ZEUS } from "./card.fixture";
import { shownWeek } from "./liveWeek";
import type { ServerWeek } from "./week";

describe("a card's address names one person (spec/12)", () => {
  test("a player by his handle, a coach by his team's code, never the other's card", () => {
    expect(pickAt(STATS, "faker", false)).toBe(FAKER);
    expect(pickAt(STATS, "t1", true)).toBe(T1_COACH);
    expect(pickAt(STATS, "t1", false)).toBeUndefined();
    expect(pickAt(STATS, "faker", true)).toBeUndefined();
    expect(pickAt(STATS, "nobody", false)).toBeUndefined();
  });
});

describe("the head's figures, ranked among his role", () => {
  test("season points and owned each place him among the mids; no form (Craig, 27 Dec 2026)", () => {
    const head = headOf(STATS, FAKER);
    expect(head).toMatchObject({ priceM: 18.5, moveM: 0.5, ownedPct: 40, ownedPlace: 2 });
    expect(head).not.toHaveProperty("form");
    expect(head.season).toMatchObject({ points: 21, place: 1, field: 3, games: 5, lines: { kills: 8, deaths: 2 } });
  });

  test("a player with no games yet shows none, not 0, and no place", () => {
    const head = headOf(STATS, BDD);
    expect(head).toMatchObject({ ownedPct: null, ownedPlace: null });
    expect(head.season).toMatchObject({ points: null, place: null, games: 0 });
  });
});

describe("the player card off the server (#891)", () => {
  const card = playerCardOf(reads({ stored: [stored("s1", 1, "KT", 12, 18 * M, ["Azir", "Orianna"]), stored("s2", 2, "GEN", 9, 18.5 * M, ["Galio", "Sylas", "Azir"])] }));

  test("his own name, team, role and price, never another player's", () => {
    expect(card).toMatchObject({ name: "Faker", team: "T1", role: "mid", priceM: 18.5, priceMove: 0.5, season: { field: "3 mids" } });
    expect(card.news).toBeUndefined();
    expect(card.legalName).toBeUndefined();
    expect(card.photo).toBeUndefined();
    expect(card.transfers).toBeUndefined();
  });

  test("his news line under the head once an admin writes it, never another's (spec/12, News)", () => {
    const news = [
      { key: "player:Faker", pick: FAKER, line: "Benched for the Wednesday series", flag: { teams: ["T1", "KT"], startsAt: 0 } },
      { key: "player:Zeus", pick: ZEUS, line: "Rested" },
    ];
    expect(playerCardOf(reads({ news })).news).toBe("Benched for the Wednesday series");
    expect(playerCardOf(reads({ pick: CHOVY, news })).news).toBeUndefined();
  });

  test("the strip: his last series with this week's live one, then his team's next, its length where listed", () => {
    expect(card.past).toMatchObject([
      { id: "s1", week: 1, day: "Wed", opponent: "KT", points: 12 },
      { id: "s2", week: 2, day: "Wed", opponent: "GEN", points: 9 },
      { id: "s3", week: 3, day: "Wed", opponent: "DK", points: 6, live: true },
    ]);
    expect(card.next).toEqual([{ id: "s4", week: 4, day: "Wed", opponent: "HLE", bestOf: 5, local: "8:00am" }]);
  });

  test("History: this week's live series tagged, then each stored, newest first, his games, the score his team's first and that week's price", () => {
    expect(card.history?.rows).toEqual([
      { id: "s3", week: 3, day: "Wed", opponent: "DK", score: [1, 0], games: 1, priceM: 18.5, points: 6, live: true },
      { id: "s2", week: 2, day: "Wed", opponent: "GEN", score: [1, 2], games: 3, priceM: 18.5, points: 9 },
      { id: "s1", week: 1, day: "Wed", opponent: "KT", score: [2, 0], games: 2, priceM: 18, points: 12 },
    ]);
    expect(card.history?.pastSeasons).toEqual([]);
  });

  test("This week by game: the champion, K/D/A, points and result", () => {
    expect(card.thisWeek).toEqual({
      week: 3,
      total: 6,
      series: [{ id: "s3", day: "Wed", opponent: "DK", score: [1, 0], state: "live", games: [{ game: 1, champion: "Azir", kda: "4/1/6", points: 6, counts: true, outcome: "W" }] }],
    });
  });

  test("your Captain's week ends on his points with the multiplier in, and what Captains averaged (Craig, 26 Dec 2026)", () => {
    const captain = { by: 1.5, points: 9, average: 14 };
    expect(playerCardOf(reads({}), captain).thisWeek).toMatchObject({ total: 9, captain: 1.5, captainsAverage: 14 });
  });

  test("the Captain's line is your own Captain's alone, off your team in that week, and never before his first game", () => {
    const games = shownWeek(GAMES, [], [], MY_WEEK.rules.bestGames);
    expect(captainWeekOf(MY_WEEK, games, FIGURES, FAKER)).toEqual({ by: 1.5, points: 13, average: 14 });
    expect(captainWeekOf(MY_WEEK, games, null, FAKER)).toMatchObject({ average: null });
    expect(captainWeekOf(MY_WEEK, games, FIGURES, ZEUS)).toBeUndefined();
    expect(captainWeekOf(MY_WEEK, games, FIGURES, CHOVY)).toBeUndefined();
    expect(captainWeekOf(MY_WEEK, { ...games, series: [] }, FIGURES, FAKER)).toBeUndefined();
  });

  test("Champions: each he has played and his games on it, no results or averages the server doesn't keep", () => {
    expect(card.champions).toEqual([{ champion: "Azir", games: 2 }, { champion: "Orianna", games: 1 }, { champion: "Galio", games: 1 }, { champion: "Sylas", games: 1 }]);
  });

  test("before a season's first series, History, Fixtures and Champions hold nothing, so each says so", () => {
    const fresh = playerCardOf(reads({ pick: BDD, schedule: { ...SCHEDULE, series: [], listed: [] }, week: { ...WEEK, series: [] } }));
    expect([fresh.history, fresh.fixtures, fresh.champions]).toEqual([undefined, undefined, undefined]);
  });

  test("the Season panel counts each line over every game, its points over the games that counted (#1021)", () => {
    const line = (name: string) => card.season.lines.find((one) => one.line === name);
    expect([line("Kills"), line("Deaths"), line("Assists")]).toEqual([
      { line: "Kills", total: 8, points: 7 },
      { line: "Deaths", total: 2, points: -2 },
      { line: "Assists", total: 0, points: 0 },
    ]);
  });

  test("a week stored before line points were leaves every line's points none, never a part-season", () => {
    const lines = playerCardOf(reads({ stats: firstWeekWithoutLinePoints(STATS) })).season.lines;
    expect(lines.map((one) => one.points)).toEqual(lines.map(() => null));
  });
});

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

  test("Roster: his team's players, yours marked, one with no games yet with no points", () => {
    const mine = { sells: [{ id: "Zeus", teamId: "T1", role: "top", won: 10 * M }], squad: { starters: [], bench: [] } } as unknown as ServerWeek;
    expect(coachCardOf(reads({ pick: T1_COACH, mine })).roster).toEqual([
      { id: "zeus", role: "top", name: "Zeus", priceM: 10, points: 5, ownedPct: 20, mine: true },
      { id: "faker", role: "mid", name: "Faker", priceM: 18.5, points: 21, ownedPct: 40 },
    ]);
  });
});

test("only a starter can be Captain: a bench player isn't one (spec/04)", () => {
  const mine = {
    sells: [FAKER, ZEUS],
    squad: { starters: [{ slot: "mid", pick: { id: "Faker", teamId: "T1", role: "mid" } }], bench: [{ id: "Zeus", teamId: "T1", role: "top" }] },
  } as unknown as ServerWeek;
  expect(placeIn(mine, FAKER)).toEqual({ mine: true, starter: true });
  expect(placeIn(mine, ZEUS)).toEqual({ mine: true, starter: false });
  expect(placeIn(null, FAKER)).toEqual({ mine: false, starter: false });
});
