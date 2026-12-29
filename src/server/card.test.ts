import { describe, expect, test, vi } from "vitest";
import type { StatsPick } from "../../convex/gameweeks/weekStats";
import { seriesRow } from "../screens/coach-card/seriesRow";
import { coachCardOf } from "../screens/coach-card/server";
import type { PlayedSeries } from "../screens/coach-card/types";
import { captainWeekOf, playerCardOf } from "../screens/player-card/server";
import { FIGURES, GAMES, MY_WEEK } from "../testing/playedWeek";
import { headOf, pickAt, placeIn } from "./card";
import { BDD, CHOVY, FAKER, firstWeekWithoutLinePoints, HOUR, M, reads, SCHEDULE, series, START, STATS, stored, T1_COACH, WEEK, ZEUS } from "./card.fixture";
import { shownWeek, type ShownWeek } from "./liveWeek";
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
      { id: "s3", week: 3, day: "Wed", opponent: "DK", score: [1, 0], games: 1, kda: "4/1/6", priceM: 18.5, points: 6, live: true },
      { id: "s2", week: 2, day: "Wed", opponent: "GEN", score: [1, 2], games: 3, priceM: 18.5, points: 9 },
      { id: "s1", week: 1, day: "Wed", opponent: "KT", score: [2, 0], games: 2, priceM: 18, points: 12 },
    ]);
    expect(card.history?.pastSeasons).toEqual([]);
  });

  test("History's K/D/A by series: his kills, deaths and assists over its games, none on a series stored before they were (#1021)", () => {
    const rows = playerCardOf(reads({ stored: [stored("s1", 1, "KT", 12, 18 * M, ["Azir", "Orianna"], { kda: [9, 3, 14] }), stored("s2", 2, "GEN", 9, 18.5 * M, ["Galio"])] })).history?.rows;
    expect(rows?.map((row) => [row.id, row.kda])).toEqual([["s3", "4/1/6"], ["s2", undefined], ["s1", "9/3/14"]]);
  });

  test("a stored K/D/A that isn't three numbers shows none, and says so", () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    const rows = playerCardOf(reads({ stored: [stored("s1", 1, "KT", 12, 18 * M, ["Azir", "Orianna"], { kda: [9, 3] })] })).history?.rows;
    expect(rows?.find((row) => row.id === "s1")?.kda).toBeUndefined();
    expect(said).toHaveBeenCalledWith(expect.stringContaining("K/D/A of 2 numbers"));
    said.mockRestore();
  });

  test("a coach's History has no K/D/A", () => {
    const coach = coachCardOf(reads({ pick: T1_COACH, stored: [stored("s1", 1, "KT", 7, 10 * M, [])] }));
    expect(coach.history?.rows.every((row) => row.kda === undefined)).toBe(true);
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

  test("Champions: each he has played and his games on it, no results or averages while a series is stored without them", () => {
    expect(card.champions).toEqual([{ champion: "Azir", games: 2 }, { champion: "Orianna", games: 1 }, { champion: "Galio", games: 1 }, { champion: "Sylas", games: 1 }]);
  });

  test("Champions: his W–L and average points over every game on it, dropped games included (Craig, 28 Dec 2026)", () => {
    // Azir in all three games of a Best of 3 at 12, 8 and 2, the 2 dropped: 7.3 (spec/12, Champions).
    const champions = playerCardOf(reads({ stored: [
      stored("s1", 1, "KT", 20, 18 * M, ["Azir", "Azir", "Azir"], { gamePoints: [12, 8, 2], gamesWon: [true, false, true] }),
      stored("s2", 2, "GEN", 5, 18.5 * M, ["Sylas"], { gamePoints: [5], gamesWon: [false] }),
    ] })).champions;
    expect(champions).toEqual([
      { champion: "Azir", games: 3, scored: { wins: 2, losses: 1, average: 22 / 3 } },
      { champion: "Sylas", games: 1, scored: { wins: 0, losses: 1, average: 5 } },
    ]);
  });

  test("Champions shows no results while any series of his is stored without each game's figures", () => {
    const champions = playerCardOf(reads({ stored: [stored("s1", 1, "KT", 20, 18 * M, ["Azir"], { gamePoints: [12], gamesWon: [true] }), stored("s2", 2, "GEN", 5, 18.5 * M, ["Azir"])] })).champions;
    expect(champions).toEqual([{ champion: "Azir", games: 2 }]);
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

// #1060: T1 v DK is over, its stats not yet stored.
describe("a card around a series' start and end", () => {
  const over: ShownWeek = { ...WEEK, series: [{ ...WEEK.series[0]!, score: [2, 0], state: "notFinal" }] };

  test("over but not final, it isn't tagged Live on the strip or in History, for a player or a coach", () => {
    for (const card of [playerCardOf(reads({ week: over })), coachCardOf(reads({ pick: T1_COACH, week: over }))]) {
      expect(card.past.at(-1)).toMatchObject({ id: "s3", score: [2, 0] });
      expect(card.past.at(-1)?.live).toBeUndefined();
      expect(card.history?.rows[0]?.live).toBeUndefined();
    }
  });

  test("not stored yet, it shows his price for the week being played, as it does once stored", () => {
    const risen: StatsPick = { ...FAKER, won: 18.7 * M, pricedFor: [{ gameweek: 3, won: 18.5 * M }] };
    expect(playerCardOf(reads({ pick: risen })).past.at(-1)).toMatchObject({ id: "s3", priceM: 18.5 });
    const kept = playerCardOf(reads({ pick: risen, week: over, stored: [stored("s3", 3, "DK", 6, 18.5 * M, ["Azir"])] }));
    expect(kept.past.at(-1)).toMatchObject({ id: "s3", priceM: 18.5 });
  });

  test("past its listed start with no reading yet, it is still first in Next 3 and Fixtures, and not in Last 3", () => {
    const listed = { ...SCHEDULE, series: [...SCHEDULE.series, series("s5", 3, START + 340 * HOUR, ["T1", "KT"], null)] };
    const week: ShownWeek = { ...WEEK, toCome: [{ id: "s5", startsAt: START + 340 * HOUR, teams: ["T1", "KT"] }] };
    const card = playerCardOf(reads({ schedule: listed, week, now: START + 341 * HOUR }));
    expect(card.next[0]).toMatchObject({ id: "s5", opponent: "KT" });
    expect(card.fixtures?.[0]).toMatchObject({ id: "s5" });
    expect(card.past.map(({ id }) => id)).not.toContain("s5");
    // Once read, it is among those played alone.
    const read: ShownWeek = { ...WEEK, series: [...WEEK.series, { ...WEEK.series[0]!, id: "s5" as ShownWeek["series"][number]["id"], teams: ["T1", "KT"], startedAt: START + 340 * HOUR, picks: [] }] };
    const playing = playerCardOf(reads({ schedule: listed, week: read, now: START + 341 * HOUR }));
    expect(playing.next.map(({ id }) => id)).toEqual(["s4"]);
    expect(playing.past.at(-1)).toMatchObject({ id: "s5", live: true });
  });

  test("the coach's series row waits for his stored result, then is in his points (spec/05)", () => {
    const coach = (week: ShownWeek) => coachCardOf(reads({ pick: T1_COACH, week })).week!;
    const games = [2, 3].map((game, i) => ({ ...WEEK.series[0]!.picks[0]!.games[0]!, game, points: [2, 3][i]!, player: undefined }));
    const at = (pick: ShownWeek["series"][number]["picks"][number], state: "notFinal" | "final"): ShownWeek => ({ ...WEEK, series: [{ ...over.series[0]!, state, picks: [pick] }] });
    const notStored = coach(at({ key: "coach:T1", team: "T1", points: 5, games }, "notFinal"));
    expect(notStored.total).toBe(5);
    expect(seriesRow(notStored.series[0] as PlayedSeries, notStored)).toBeUndefined();
    const kept = coach(at({ key: "coach:T1", team: "T1", points: 8, coachResult: 3, games }, "final"));
    expect(kept.total).toBe(8);
    expect(seriesRow(kept.series[0] as PlayedSeries, kept)).toEqual(["Series win", "+3"]);
  });
});

// #1076: Zeus plays week 3 for Hanwha Life, and an admin moves him to T1 from week 4.
describe("the card of a player who has moved team with his old team's week still being played", () => {
  const moved: StatsPick = { ...ZEUS, playedFor: [{ gameweek: 3, team: "HLE" }] };
  const his = (team: string) => ({ key: "player:Zeus", team, points: 22, games: [{ game: 1, points: 22, counted: true, lines: [], lengthSeconds: 1800, won: true, player: { role: "top" as const, champion: "Jax", kda: [9, 0, 4] as [number, number, number], multikill: 1 } }] });
  const played = (team: string): ShownWeek["series"][number] => ({ ...WEEK.series[0]!, id: "s5" as ShownWeek["series"][number]["id"], teams: ["GEN", "HLE"], score: [0, 2], state: "notFinal", picks: [his(team)] });
  const schedule = { ...SCHEDULE, series: [...SCHEDULE.series, series("s6", 3, START + 360 * HOUR, ["KT", "HLE"], null), series("s7", 3, START + 361 * HOUR, ["GEN", "T1"], null)] };
  const week: ShownWeek = { ...WEEK, series: [...WEEK.series, played("HLE")], toCome: [{ id: "s6", startsAt: START + 360 * HOUR, teams: ["KT", "HLE"] }, { id: "s7", startsAt: START + 361 * HOUR, teams: ["GEN", "T1"] }] };
  const card = playerCardOf(reads({ pick: moved, schedule, week }));

  test("This week holds the series he scored in and his old team's to come, none of his new team's", () => {
    expect(card.team).toBe("T1");
    expect(card.thisWeek?.total).toBe(22);
    expect(card.thisWeek?.series).toMatchObject([
      { id: "s5", opponent: "GEN", score: [2, 0], state: "final", games: [{ points: 22 }] },
      { id: "s6", opponent: "KT", state: "upcoming" },
    ]);
  });

  test("Last 3 and History hold the series he played alone, and Next 3 his new team's from the week he joins", () => {
    expect(card.past).toMatchObject([{ id: "s5", opponent: "GEN", score: [2, 0], games: 1, points: 22 }]);
    expect(card.past[0]?.live).toBeUndefined();
    expect(card.history?.rows.map(({ id }) => id)).toEqual(["s5"]);
    expect(card.next).toMatchObject([{ id: "s6", week: 3, opponent: "KT" }, { id: "s4", week: 4, opponent: "HLE" }]);
  });

  test("a series he has points in counts whichever team he played it for, before an admin has moved him", () => {
    const early = playerCardOf(reads({ pick: ZEUS, week: { ...WEEK, series: [played("HLE")] } }));
    expect(early.thisWeek).toMatchObject({ total: 22, series: [{ id: "s5", opponent: "GEN", score: [2, 0] }] });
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

test("only a starter can be Captain: a bench player isn't one (spec/04)", () => {
  const mine = {
    sells: [FAKER, ZEUS],
    squad: { starters: [{ slot: "mid", pick: { id: "Faker", teamId: "T1", role: "mid" } }], bench: [{ id: "Zeus", teamId: "T1", role: "top" }] },
  } as unknown as ServerWeek;
  expect(placeIn(mine, FAKER)).toEqual({ mine: true, starter: true });
  expect(placeIn(mine, ZEUS)).toEqual({ mine: true, starter: false });
  expect(placeIn(null, FAKER)).toEqual({ mine: false, starter: false });
});
