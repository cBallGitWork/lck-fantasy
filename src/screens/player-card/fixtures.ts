// Faker's card on the pictures' made-up Split 1 (docs/design/approved/player-card/card.html), built on
// src/fixtures/week3.ts. Every number is an example. One moment, the preview's (src/fixtures/weeks.ts,
// NOW): Week 3, Saturday, T1 v DK game 2 live. From Pick Team the card carries its keys; from Points
// only Compare.

import { CAPTAIN_MULTIPLIER, COMPETITION_TITLE, countedGames, seriesPoints, gameAt, kdaText, LIVE_SERIES_ID, livePointsOf, pickedAt, playerId, POINTS_SQUAD, rankAmong, statsOf, WEEK3_SERIES_AT_POINTS, weekGamesOf, type TeamCode } from "../../fixtures/week3";
import { photoOf } from "../../fixtures/photos";
import { hangulOf } from "../../fixtures/rosters";
import { playedFromSide, seriesById } from "../../fixtures/series";
import { FAKER_SEASON, last3, playedBy, T1_FIXTURES, T1_NEXT3 } from "../../fixtures/t1Season";
import type { CardFixture, StripNext, StripPast } from "../../parts";
import type { CardGame, CardWeek, PlayerCardData, WeekSeries } from "./types";

const NAME = "Faker";
const TEAM: TeamCode = "T1";

const AT_PICK_TEAM = pickedAt(NAME);
const IN_STATS = statsOf(NAME);
const AT_POINTS = POINTS_SQUAD.find((p) => p.name === NAME);
if (!AT_POINTS) throw new Error(`${NAME} is missing from the Points squad`);

const seriesAtPoints = (id: string) => seriesById(WEEK3_SERIES_AT_POINTS, id);

/** His points so far in a Week 3 series, before the Captain's ×1.5, as Points shows a series. */
function rawPointsIn(id: string): number {
  const played = AT_POINTS?.series.find((s) => s.id === id);
  if (!played) throw new Error(`${NAME} has no ${id} in Week 3`);
  return seriesPoints(played.games);
}

/** T1's next series, from the shared T1 season. */
const FIXTURES: CardFixture[] = [...T1_FIXTURES];

const NEXT: StripNext[] = T1_NEXT3.map(({ id, week, day, bestOf, opponent }) => ({ id, week, day, bestOf, opponent }));

/** His last three series, oldest first: his last two played, then T1 v DK so far. */
const PAST: StripPast[] = [
  ...last3(FAKER_SEASON)
    .slice(1)
    .map(({ id, week, day, opponent, points }) => ({ id, week, day, opponent, points })),
  { id: LIVE_SERIES_ID, week: 3, day: seriesAtPoints(LIVE_SERIES_ID).day, opponent: "DK", points: rawPointsIn(LIVE_SERIES_ID), live: true },
];

/** Each played series' K/D/A and his price then, in T1_PLAYED's order (newest first). */
const HISTORY_KDA_PRICE: [kda: string, priceM: number][] = [
  ["18/3/20", 18.5],
  ["13/6/14", 18.0],
  ["14/4/16", 18.0],
  ["9/3/11", 17.5],
  ["7/9/10", 17.5],
];

/** A game of his at the Points picture's moment, as every page shows it (src/fixtures/games.ts): W or L once over, the clock while live. */
function gameAtPoints(id: string, index: number, counted: ReadonlySet<number>): Omit<CardGame, "points"> {
  const detail = weekGamesOf(NAME, id)[index];
  if (!detail?.champion || !detail.kda) throw new Error(`Game ${index + 1} of ${id} has no champion or K/D/A`);
  const { clock, won } = gameAt(seriesAtPoints(id), index, TEAM);
  return {
    champion: detail.champion,
    kda: kdaText(detail.kda),
    counts: counted.has(index),
    ...(clock ? { clock } : won !== undefined ? { outcome: won ? "W" : "L" } : {}),
  };
}

const WEEK3_AT_POINTS: CardWeek = {
  week: 3,
  series: AT_POINTS.series.map(({ id, games }): WeekSeries => {
    const s = seriesAtPoints(id);
    const side = playedFromSide(s, TEAM);
    return {
      id,
      day: s.day,
      opponent: side.opponent,
      score: side.score,
      state: s.state === "live" ? "live" : "final",
      games: games.map((points, i) => ({ ...gameAtPoints(id, i, countedGames(games)), points })),
    };
  }),
  captain: CAPTAIN_MULTIPLIER,
  // Made up, until the season has managers.
  captainsAverage: 19,
  // Made up as his Stats owned share, as Series' is, until the backend counts it (#36).
  eoPct: IN_STATS.ownedPct,
  total: livePointsOf(playerId(NAME)),
};

/** Week 4 before T1's first series, a later moment than the preview's: each series with its time, no points yet. */
export const WEEK4_BEFORE_GAMES: CardWeek = {
  week: 4,
  series: T1_FIXTURES.filter((s) => s.week === 4).map(({ id, day, opponent, local }): WeekSeries => ({ id, day, opponent, state: "upcoming", local })),
  total: 0,
};

const FAKER = { name: NAME, hangul: hangulOf(NAME), legalName: "Lee Sang-hyeok", role: "mid", team: TEAM, photo: photoOf(NAME) } as const;

/** Opened from Pick Team: the History, Fixtures and Champions pictures, at the preview's moment. */
export const CARD_FROM_PICK_TEAM: PlayerCardData = {
  ...FAKER,
  season: {
    points: IN_STATS.points,
    place: FAKER_SEASON.place,
    field: `${FAKER_SEASON.of} mids`,
    games: FAKER_SEASON.games,
    lines: [...FAKER_SEASON.lines],
  },
  priceM: AT_PICK_TEAM.priceM,
  priceMove: FAKER_SEASON.riseM,
  form: AT_PICK_TEAM.form,
  formPlace: rankAmong(NAME, (p) => p.points),
  ownedPct: IN_STATS.ownedPct,
  ownedPlace: rankAmong(NAME, (p) => p.ownedPct),
  transfers: { in: 1204, out: 310 },
  past: PAST,
  next: NEXT,
  thisWeek: WEEK3_AT_POINTS,
  fixtures: FIXTURES,
  history: {
    competition: COMPETITION_TITLE,
    rows: playedBy(FAKER_SEASON).map((s, i) => {
      const [kda, priceM] = HISTORY_KDA_PRICE[i] ?? [];
      if (kda === undefined || priceM === undefined) throw new Error(`${NAME} has no K/D/A or price for ${s.id}`);
      return { ...s, kda, priceM };
    }),
    pastSeasons: [
      { name: "LCK 2026", games: 98, kda: "392/171/598", points: 412 },
      { name: "LCK 2025", games: 104, kda: "405/188/611", points: 455 },
    ],
  },
  // His 13 games so far, the season panel's.
  champions: [
    { champion: "Azir", games: 4, scored: { wins: 3, losses: 1, average: 4.8 } },
    { champion: "Galio", games: 3, scored: { wins: 3, losses: 0, average: 5.7 } },
    { champion: "Orianna", games: 2, scored: { wins: 1, losses: 1, average: 4.0 } },
    { champion: "Sylas", games: 2, scored: { wins: 2, losses: 0, average: 4.0 } },
    { champion: "Taliyah", games: 1, scored: { wins: 0, losses: 1, average: 2.0 } },
    { champion: "Ryze", games: 1, scored: { wins: 1, losses: 0, average: 1.0 } },
  ],
};

/** The Fixtures picture: the same moment, with a news line. */
export const CARD_WITH_NEWS: PlayerCardData = { ...CARD_FROM_PICK_TEAM, news: "Rested for Wednesday's series" };

/** Opened from Points: the This week picture, the same card and moment. */
export const CARD_FROM_POINTS: PlayerCardData = CARD_FROM_PICK_TEAM;

/** His mark in Baron Steal FC at the Pick Team picture's moment. */
export const MARK_AT_PICK_TEAM = AT_PICK_TEAM.mark;
