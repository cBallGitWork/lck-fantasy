// The Live picture's made-up data (docs/design/approved/live/), built on Week 3 at the
// Points picture's moment. Each player's week is the shared squad's (MY_WEEK3), so Live, Points
// and Home agree; the backend computes them later (#33, #34).
import {
  BEST_OF,
  CAPTAIN_MULTIPLIER,
  COMPETITION,
  kdaText,
  LIVE_SERIES_ID,
  MY_WEEK3,
  SIGNED_IN,
  playedIn,
  playerId,
  POINTS_SQUAD,
  POINTS_WEEK,
  rawWeekOf,
  WEEK3_FINAL,
  WEEK3_FINAL_SQUAD,
  WEEK3_SERIES_AT_POINTS,
  WEEK3_SERIES_FINAL,
  weekGamesOf,
  type PointsPick,
  type Series,
} from "../../fixtures/week3";
import { TOP_MANAGER as SHARED_TOP_MANAGER } from "../../fixtures/managers";
import { fromSide, seriesById, seriesOf } from "../../fixtures/series";
import { STREAMS, type Stream } from "../../fixtures/streams";
import { weekLine } from "../../parts";
import type { LiveDownProps, LiveIdleProps, LiveNowProps, Panel, PanelPlayer, RestPlayer, WeekSeries } from "./types";

/** With nothing live, every stream is greyed. */
export const IDLE_STREAMS: Stream[] = STREAMS.map((s) => ({ ...s, live: false }));

/** The made-up manager with the week's Highest at every moment: Highest › opens his Points. */
const TOP_MANAGER = SHARED_TOP_MANAGER.id;

const STAGE = weekLine(COMPETITION, POINTS_WEEK.week);

const LIVE_SERIES = seriesById(WEEK3_SERIES_AT_POINTS, LIVE_SERIES_ID);
const LAST_SERIES = seriesById(WEEK3_SERIES_FINAL, LIVE_SERIES_ID);
const NEXT_SERIES = seriesById(WEEK3_SERIES_AT_POINTS, "w3-sun-1");

type Moment = "live" | "idle";

/** The squad and the week's series at each moment. */
const SQUAD: Record<Moment, PointsPick[]> = { live: POINTS_SQUAD, idle: WEEK3_FINAL_SQUAD };
const WEEK_SERIES: Record<Moment, Series[]> = { live: WEEK3_SERIES_AT_POINTS, idle: WEEK3_SERIES_FINAL };

const starters = POINTS_SQUAD.filter((p) => p.slot !== "bench");
const playsIn = (p: PointsPick) => p.series.some((s) => s.id === LIVE_SERIES.id);
/** The Captain's sum at a moment: his week before the ×1.5. */
const sumOf = (moment: Moment, p: PointsPick) => {
  const then = SQUAD[moment].find((pick) => pick.name === p.name);
  return p.mark === "C" && then ? { sum: { before: rawWeekOf(then), by: CAPTAIN_MULTIPLIER } } : {};
};
const base = (moment: Moment, p: PointsPick) => ({ id: playerId(p.name), name: p.name, team: p.team, role: p.role, mark: p.mark, points: points(moment, p), ...sumOf(moment, p) });
/** Each of a team's series in the week, from its side: the day, the other team, the score once it has one. */
const weekSeries = (moment: Moment, team: string): WeekSeries[] => seriesOf(WEEK_SERIES[moment], team).map((s) => ({ day: s.day, ...fromSide(s, team) }));
const liveGames = (p: PointsPick) => p.series.find((s) => s.id === LIVE_SERIES.id)?.games ?? [];

/** Each player's week points at each moment, from the shared squad. */
const WEEK_POINTS: Record<Moment, Readonly<Record<string, number>>> = {
  live: MY_WEEK3.live,
  idle: MY_WEEK3.final,
};
/** A player's K/D/A in the live game, as every page shows it (src/fixtures/games.ts). */
const liveKda = (p: PointsPick) => {
  const kda = weekGamesOf(p.name, LIVE_SERIES.id)[(LIVE_SERIES.liveGame ?? 0) - 1]?.kda;
  return kda && kdaText(kda);
};
/** The finished T1 2–0 DK from the shared squad: each player's games, and a coach's series result. */
const finalIn = (p: PointsPick) => playedIn(p.name, LIVE_SERIES.id, true);

function points(moment: Moment, p: PointsPick) {
  const week = WEEK_POINTS[moment][playerId(p.name)];
  if (week === undefined) throw new Error(`No ${moment} points for ${p.name}`);
  return week;
}
const rest = (moment: Moment): RestPlayer[] => starters.filter((p) => !playsIn(p)).map((p) => ({ ...base(moment, p), series: weekSeries(moment, p.team) }));

const livePlayers: PanelPlayer[] = starters.filter(playsIn).map((p) => ({ ...base("live", p), games: liveGames(p), liveGame: true, kda: liveKda(p) }));
const finalPlayers: PanelPlayer[] = starters.filter(playsIn).map((p) => ({ ...base("idle", p), games: finalIn(p).games, result: finalIn(p).coachResult }));

const bug = (s: Series) => {
  if (!s.score) throw new Error(`Series ${s.id} has no score`);
  return { home: s.home, away: s.away, score: s.score };
};

/** The pictures' manager has a week: a panel, never none. */
type WithPanel = { panel: Panel };

/** A series live: T1 1–0 DK, game 2 (`1440.png`). */
export const LIVE_NOW: Omit<LiveNowProps, "picker"> & WithPanel = {
  account: SIGNED_IN,
  bug: { ...bug(LIVE_SERIES), game: LIVE_SERIES.liveGame ?? 1, bestOf: BEST_OF, stage: STAGE },
  panel: {
    week: { week: POINTS_WEEK.week, total: MY_WEEK3.liveTotal, average: POINTS_WEEK.average, highest: { points: POINTS_WEEK.highest, by: TOP_MANAGER }, notFinal: true },
    series: { home: LIVE_SERIES.home, away: LIVE_SERIES.away },
    players: livePlayers,
    rest: rest("live"),
  },
};

/** The live feed down at the same moment: every point stays at the last reading, under Not final,
 *  until the final points land (spec/11, Live). */
export const LIVE_DOWN: Omit<LiveDownProps, "picker"> & WithPanel = LIVE_NOW;

/** Nothing live: Sunday morning before KRX v BRO; Saturday's T1 2–0 DK final (`1440-idle.png`). */
export const LIVE_IDLE: Omit<LiveIdleProps, "picker"> & WithPanel = {
  account: SIGNED_IN,
  next: {
    home: NEXT_SERIES.home,
    away: NEXT_SERIES.away,
    day: "Sunday 17 Jan",
    stage: STAGE,
    bestOf: BEST_OF,
    local: NEXT_SERIES.local,
    countdown: { days: 0, hours: 1, minutes: 20 },
  },
  last: { ...bug(LAST_SERIES), day: "Saturday 16 Jan", final: true, bestOf: BEST_OF, stage: STAGE },
  panel: {
    week: { week: POINTS_WEEK.week, total: MY_WEEK3.finalTotal, average: WEEK3_FINAL.average, highest: { points: WEEK3_FINAL.highest, by: TOP_MANAGER }, notFinal: false },
    series: { home: LAST_SERIES.home, away: LAST_SERIES.away },
    players: finalPlayers,
    rest: rest("idle"),
  },
};
