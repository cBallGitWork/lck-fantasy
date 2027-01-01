// The server's reads as Compare's two sides (#894): the figures each one's card shows, by the cards' own reader. Pure, so
// it is tested without a deployment. A line's points read as none while a week of his is stored without them.
import type { StatsPick } from "../../../convex/gameweeks/weekStats";
import { comingRowsOf, headOf, headsById, playedRowsOf, seasonLinesOf, STRIP } from "../../server/card";
import type { CardReads } from "../../server/useCard";
import { pageId } from "../../server/week";
import type { ComparePlayer, SearchRow } from "./fixtures";

/** One side of Compare. */
export function comparePlayerOf(reads: CardReads): ComparePlayer {
  const { stats, pick, zone } = reads;
  const head = headOf(stats, pick);
  return {
    id: pageId(pick),
    name: head.name,
    team: head.team,
    role: head.role,
    games: head.season.games,
    season: { points: head.season.points, rank: head.season.place, among: head.season.field },
    priceM: head.priceM,
    ...(head.moveM !== 0 && { moveM: head.moveM }),
    ownedPct: head.ownedPct,
    last3: playedRowsOf({ ...reads, coach: head.role === "coach" }, zone).slice(-STRIP),
    next3: comingRowsOf(reads, zone).slice(0, STRIP),
    lines: seasonLinesOf(head),
  };
}

/** How many of his next series a row of the search shows. */
const ROW_SERIES = 2;

/** The search's players and coaches: everyone the season prices, each with his next series, worked out once for all who
 *  have been with a team alike. */
export function searchRowsOf(reads: Pick<CardReads, "stats" | "schedule" | "week" | "now" | "zone">): SearchRow[] {
  const heads = headsById(reads.stats);
  const byTeam = new Map<string, SearchRow["next"]>();
  const nextOf = (pick: StatsPick) => {
    const key = JSON.stringify([pick.teamId, pick.playedFor, pick.left, pick.won === null]);
    const next = byTeam.get(key) ?? comingRowsOf({ ...reads, pick }, reads.zone).slice(0, ROW_SERIES);
    byTeam.set(key, next);
    return next;
  };
  return reads.stats.picks.map((pick) => {
    const id = pageId(pick);
    const { name, team, role, priceM, season } = heads.get(id)!;
    return { id, name, team, role, priceM, points: season.points, next: nextOf(pick) };
  });
}
