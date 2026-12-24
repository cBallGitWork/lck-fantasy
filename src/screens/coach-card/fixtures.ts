// kkOma's card on the made-up Split 1 (docs/design/approved/coach-card/coach.html), at the preview's
// one moment (src/fixtures/weeks.ts, NOW): Week 3 Saturday, T1 v DK game 2 live. From Pick Team the
// card carries Sell and the Roster; from Points only Compare. Its series and points come from
// the shared Week 3 (week3.ts).
import { hangulOf, ROSTERS, T1_PRICES_M } from "../../fixtures/rosters";
import { playedFromSide, seriesById } from "../../fixtures/series";
import { KKOMA_SEASON, last3, playedBy, T1_FIXTURES, T1_NEXT3 } from "../../fixtures/t1Season";
import { BEST_OF, COMPETITION_TITLE, countedGames, gameAt, MY_PLAYERS, pickedAt, playerId, POINTS_SQUAD, rankAmong, seriesPoints, statsOf, WEEK3_SERIES_AT_POINTS, weekGamesOf } from "../../fixtures/week3";
import { bestOf, type StripNext, type StripPast, sum } from "../../parts";
import type { RoleKey } from "../../rift";
import type { CoachCardData, CoachHistory, CoachWeek, FixtureRow, HistoryRow, PlayedSeries, RosterRow, SeasonLine, WeekSeries } from "./types";

const HEAD = { id: playerId("kkOma"), team: "T1", name: "kkOma", hangul: hangulOf("kkOma"), legal: "Kim Jeong-gyun" } as const;

/** T1's player in roster place `i`, from the shared roster, with his price, points and owned % from Stats. */
function t1Player(role: RoleKey, i: number): RosterRow {
  const name = ROSTERS.T1[i]?.[0];
  const priceM = T1_PRICES_M[i];
  if (name === undefined || priceM === undefined) throw new Error(`T1 has no rostered player ${i}`);
  const { points, ownedPct } = statsOf(name);
  return { role, name, priceM, points, ownedPct, mine: MY_PLAYERS.has(name) || undefined };
}

/** The series line's points (spec/05), held per competition. */
const SERIES_WON = 3;
const SERIES_LOST = -1;
const FORMAT = bestOf(BEST_OF);

const NEXT: StripNext[] = T1_NEXT3.map(({ id, week, day, opponent, bestOf }) => ({ id, week, day, opponent, bestOf }));

/** T1's next series, as the player card's Fixtures draws them. */
const FIXTURES: FixtureRow[] = T1_FIXTURES.map(({ id, week, day, opponent, local }) => ({ id, week, day, opponent, format: FORMAT, local }));

/** His price in m in each of T1's series, in T1_PLAYED's order (newest first). */
const HISTORY_PRICES = [7.0, 6.5, 6.5, 6.5, 6.5];

const AT_PICK_TEAM = pickedAt(HEAD.name);

const COACH = POINTS_SQUAD.find((p) => p.slot === "coach");
if (!COACH?.series) throw new Error("Week 3's Points squad has no coach with series");

function weekSeries(id: string, games: number[], coachResult?: number): PlayedSeries {
  const s = seriesById(WEEK3_SERIES_AT_POINTS, id);
  const side = playedFromSide(s, HEAD.team);
  const lines = weekGamesOf(HEAD.name, id);
  const counted = countedGames(games);
  return {
    id,
    day: s.day,
    opponent: side.opponent,
    score: side.score,
    state: s.state === "live" ? "live" : "final",
    games: games.map((points, i) => {
      const { won, clock } = gameAt(s, i, HEAD.team);
      return {
        result: won === undefined ? undefined : won ? "W" : "L",
        lines: [...(lines[i]?.lines ?? [])],
        points,
        counts: counted.has(i),
        clock,
      };
    }),
    points: seriesPoints(games, coachResult),
  };
}

const WEEK3_COACH_SERIES = COACH.series.map((s) => weekSeries(s.id, s.games, s.coachResult));
const WEEK3: CoachWeek = {
  week: 3,
  series: WEEK3_COACH_SERIES,
  total: sum(WEEK3_COACH_SERIES.map((s) => s.points)),
  seriesWon: SERIES_WON,
  seriesLost: SERIES_LOST,
};

/** Week 4 before T1's first series, a later moment than the preview's: each series with its time, no points yet. */
export const WEEK4_BEFORE_SERIES: CoachWeek = {
  week: 4,
  series: T1_FIXTURES.filter((s) => s.week === 4).map(({ id, day, opponent, local }): WeekSeries => ({ id, day, opponent, state: "upcoming", local })),
  total: 0,
  seriesWon: SERIES_WON,
  seriesLost: SERIES_LOST,
};

/** His series played so far, newest first, each with its price. */
const PLAYED_ROWS: HistoryRow[] = playedBy(KKOMA_SEASON).map(({ week, day, opponent, score, games, points, id }, i) => {
  const priceM = HISTORY_PRICES[i];
  if (priceM === undefined) throw new Error(`${HEAD.name} has no price for ${id}`);
  return { id, week, day, opponent, score, games, priceM, points };
});

const PAST_SEASONS = [
  { season: "LCK 2026", games: 98, points: 284 },
  { season: "LCK 2025", games: 104, points: 322 },
];


const LIVE = WEEK3_COACH_SERIES.find((s) => s.state === "live");
if (!LIVE) throw new Error("Week 3 at Points has no live T1 series");

/** His last three series, oldest first: his last two played, then T1 v DK so far. */
const PAST: StripPast[] = [
  ...last3(KKOMA_SEASON)
    .slice(1)
    .map(({ id, week, day, opponent, points }) => ({ id, week, day, opponent, points })),
  { id: LIVE.id, week: WEEK3.week, day: LIVE.day, opponent: LIVE.opponent, points: LIVE.points, live: true },
];

/** History at Points' moment: T1 v DK live, its points so far, in place of its final row. */
const HISTORY_AT_POINTS: CoachHistory = {
  competition: COMPETITION_TITLE,
  rows: [
    { id: LIVE.id, week: WEEK3.week, day: LIVE.day, opponent: LIVE.opponent, score: LIVE.score, games: LIVE.games.length, priceM: AT_PICK_TEAM.priceM, points: LIVE.points, live: true },
    ...PLAYED_ROWS,
  ],
  past: PAST_SEASONS,
};

/** Opened from Points, at the preview's moment: This week is the drawn tab, and no Roster. */
export const FROM_POINTS: CoachCardData = {
  head: HEAD,
  meta: {
    priceM: AT_PICK_TEAM.priceM,
    moveM: KKOMA_SEASON.riseM,
    form: AT_PICK_TEAM.form,
    formRank: rankAmong(HEAD.name, (p) => p.points),
    ownedPct: statsOf(HEAD.name).ownedPct,
    ownedRank: rankAmong(HEAD.name, (p) => p.ownedPct),
    transfers: { in: 310, out: 95 },
  },
  season: {
    points: statsOf(HEAD.name).points,
    rank: KKOMA_SEASON.place,
    of: KKOMA_SEASON.of,
    games: KKOMA_SEASON.games,
    lines: KKOMA_SEASON.lines.map(({ line, total, points, series }): SeasonLine => ({ name: line, total, points, series: series ?? false })),
  },
  past: PAST,
  next: NEXT,
  week: WEEK3,
  fixtures: FIXTURES,
  history: HISTORY_AT_POINTS,
};

/** Opened from Pick Team: the same card and moment, with the Roster. History is the drawn tab. */
export const FROM_PICK_TEAM: CoachCardData = {
  ...FROM_POINTS,
  roster: [t1Player("top", 0), t1Player("jng", 1), t1Player("mid", 2), t1Player("bot", 3), t1Player("sup", 4)],
};
