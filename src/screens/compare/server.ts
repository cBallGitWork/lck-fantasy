// The server's reads as Compare's two sides (#894): the figures each one's card shows, by the cards' own reader. Pure, so
// it is tested without a deployment. The server keeps no points by game line, so those read as none.
import type { SeasonStats } from "../../../convex/gameweeks/weekStats";
import { comingRowsOf, headOf, playedRowsOf, seasonLinesOf, STRIP } from "../../server/card";
import type { CardReads } from "../../server/useCard";
import { pageId } from "../../server/week";
import type { ComparePlayer, SearchRow } from "./fixtures";

/** One side of Compare. */
export function comparePlayerOf(reads: CardReads): ComparePlayer {
  const { stats, schedule, pick, now, zone } = reads;
  const head = headOf(stats, pick);
  return {
    id: pageId(pick),
    name: head.name,
    team: head.team,
    role: head.role,
    games: head.season.games,
    season: { points: head.season.points, rank: head.season.place, among: head.season.field },
    form: head.form,
    priceM: head.priceM,
    ...(head.moveM !== 0 && { moveM: head.moveM }),
    ownedPct: head.ownedPct,
    last3: playedRowsOf({ ...reads, coach: head.role === "coach" }, zone).slice(-STRIP),
    next3: comingRowsOf(schedule, pick.teamId, now, zone).slice(0, STRIP),
    lines: seasonLinesOf(head),
  };
}

/** The search's players and coaches: everyone the season prices. */
export const searchRowsOf = (stats: SeasonStats): SearchRow[] =>
  stats.picks.map((pick) => {
    const { name, team, role, priceM, season } = headOf(stats, pick);
    return { id: pageId(pick), name, team, role, priceM, points: season.points };
  });
