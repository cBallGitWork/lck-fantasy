// The Live picture's made-up data (docs/design/approved/live/), built on Week 3 at the
// Points picture's moment. Each player's week is the shared squad's (MY_WEEK3), so Live, Points
// and Home agree; the backend computes them later (#33, #34).
import {
  BEST_OF,
  CAPTAIN_MULTIPLIER,
  COMPETITION,
  countedGames,
  kdaText,
  LIVE_SERIES_ID,
  LIVE_SERIES_LENGTHS,
  MY_WEEK3,
  SIGNED_IN,
  playerId,
  POINTS_SQUAD,
  POINTS_WEEK,
  rawWeekOf,
  WEEK3_FINAL,
  WEEK3_FINAL_SQUAD,
  WEEK3_SERIES_AT_POINTS,
  WEEK3_SERIES_FINAL,
  weekGamesOf,
  winnerOf,
  seriesPoints,
  type PointsPick,
  type Series,
} from "../../fixtures/week3";
import { TOP_MANAGER as SHARED_TOP_MANAGER } from "../../fixtures/managers";
import { fromSide, seriesById, seriesOf } from "../../fixtures/series";
import { workedOf } from "../../fixtures/workedGames";
import { STREAMS, type Stream } from "../../fixtures/streams";
import { weekLine } from "../../parts";
import { topLine } from "./server";
import type { LiveDownProps, LiveIdleProps, LiveNowProps, Panel, PanelPlayer, PlayerSeries, PlayingGame } from "./types";

/** With nothing live, every stream is greyed. */
export const IDLE_STREAMS: Stream[] = STREAMS.map((s) => ({ ...s, live: false }));

/** The made-up manager with the week's Highest at every moment: Highest › opens his Points. */
const TOP_MANAGER = SHARED_TOP_MANAGER.id;

const STAGE = weekLine(COMPETITION, POINTS_WEEK.week);

const LIVE_SERIES = seriesById(WEEK3_SERIES_AT_POINTS, LIVE_SERIES_ID);
/** Sunday's two, still to come. */
const [NEXT_SERIES, ALSO] = ["w3-sun-1", "w3-sun-2"].map((id) => seriesById(WEEK3_SERIES_AT_POINTS, id)) as [Series, Series];
/** Saturday's two, the later first. */
const LAST = [LIVE_SERIES_ID, "w3-sat-1"].map((id) => seriesById(WEEK3_SERIES_FINAL, id));

type Moment = "live" | "idle";

/** The squad, the week's series and each player's week points at each moment, all shared. */
const SQUAD: Record<Moment, PointsPick[]> = { live: POINTS_SQUAD, idle: WEEK3_FINAL_SQUAD };
const WEEK_SERIES: Record<Moment, Series[]> = { live: WEEK3_SERIES_AT_POINTS, idle: WEEK3_SERIES_FINAL };
const WEEK_POINTS: Record<Moment, Readonly<Record<string, number>>> = { live: MY_WEEK3.live, idle: MY_WEEK3.final };

function points(moment: Moment, p: PointsPick) {
  const week = WEEK_POINTS[moment][playerId(p.name)];
  if (week === undefined) throw new Error(`No ${moment} points for ${p.name}`);
  return week;
}

/** Each of a player's series in the week, from his team's side. */
const seriesIn = (moment: Moment, p: PointsPick): PlayerSeries[] =>
  seriesOf(WEEK_SERIES[moment], p.team).map((s) => {
    const { opponent, score } = fromSide(s, p.team);
    const shown = { day: s.day, opponent };
    const his = p.series.find((one) => one.id === s.id);
    if (s.state === "next") return { ...shown, local: s.local };
    if (s.state !== "live") return { ...shown, score, points: his && seriesPoints(his.games, his.coachResult) };
    const counted = countedGames(his?.games ?? []);
    return { ...shown, games: (his?.games ?? []).map((points, i) => ({ points, counted: counted.has(i) })) };
  });

/** The live game as he is playing it; none for a coach. */
function playingAt(p: PointsPick): PlayingGame | undefined {
  const game = LIVE_SERIES.liveGame ?? 1;
  const detail = weekGamesOf(p.name, LIVE_SERIES.id)[game - 1];
  return detail?.kda && { game, champion: detail.champion, kda: kdaText(detail.kda), line: topLine(workedOf(p, detail)) };
}

const playsIn = (p: PointsPick) => p.series.some((s) => s.id === LIVE_SERIES.id);
const starters = (moment: Moment) => SQUAD[moment].filter((p) => p.slot !== "bench");

/** A player's row at a moment: his week is the shared squad's, the Captain's sum before the ×1.5. */
const rowOf = (moment: Moment, p: PointsPick): PanelPlayer => ({
  id: playerId(p.name), name: p.name, team: p.team, role: p.role, mark: p.mark, points: points(moment, p),
  ...(p.mark === "C" && { sum: { before: rawWeekOf(p), by: CAPTAIN_MULTIPLIER } }),
  series: seriesIn(moment, p),
  ...(moment === "live" && playsIn(p) && { playing: playingAt(p) }),
});

/** The pictures' manager has a week: a panel, never none. */
type WithPanel = { panel: Panel };

/** A series live: T1 1–0 DK, game 2 (`1440.png`). */
export const LIVE_NOW: Omit<LiveNowProps, "picker"> & WithPanel = {
  account: SIGNED_IN,
  bug: {
    home: LIVE_SERIES.home, away: LIVE_SERIES.away, score: LIVE_SERIES.score ?? [0, 0], bestOf: BEST_OF, stage: STAGE, game: LIVE_SERIES.liveGame ?? 1, clock: LIVE_SERIES.clock,
    played: [{ game: 1, winner: winnerOf(LIVE_SERIES.id, 0), clock: LIVE_SERIES_LENGTHS[0] }],
  },
  panel: {
    week: { week: POINTS_WEEK.week, total: MY_WEEK3.liveTotal, average: POINTS_WEEK.average, highest: { points: POINTS_WEEK.highest, by: TOP_MANAGER }, notFinal: true },
    players: starters("live").filter(playsIn).map((p) => rowOf("live", p)),
    rest: starters("live").filter((p) => !playsIn(p)).map((p) => rowOf("live", p)),
  },
};

/** The live feed down at the same moment: every point stays at the last reading, under Not final,
 *  until the final points land (spec/11, Live); the clock has stopped, so none shows. */
export const LIVE_DOWN: Omit<LiveDownProps, "picker"> & WithPanel = { ...LIVE_NOW, bug: { ...LIVE_NOW.bug, clock: undefined } };

/** Nothing live: Sunday morning before KRX v BRO, the week's last two series still to come (`1440-idle.png`). */
export const LIVE_IDLE: Omit<LiveIdleProps, "picker"> & WithPanel = {
  account: SIGNED_IN,
  stage: STAGE,
  next: {
    id: NEXT_SERIES.id,
    week: POINTS_WEEK.week,
    home: NEXT_SERIES.home,
    away: NEXT_SERIES.away,
    day: NEXT_SERIES.day,
    local: NEXT_SERIES.local,
    bestOf: BEST_OF,
    countdown: { days: 0, hours: 1, minutes: 20 },
    also: [ALSO],
    today: true,
  },
  last: LAST,
  panel: {
    week: { week: POINTS_WEEK.week, total: MY_WEEK3.finalTotal, average: WEEK3_FINAL.average, highest: { points: WEEK3_FINAL.highest, by: TOP_MANAGER }, notFinal: true },
    players: [],
    rest: starters("idle").map((p) => rowOf("idle", p)),
  },
};
