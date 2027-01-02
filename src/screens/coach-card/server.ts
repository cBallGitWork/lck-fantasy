// The server's reads as the coach card (#891): any priced coach's own figures, by his team's code. Pure, so it is
// tested without a deployment. His legal name is his region's file's (shared/legalNames.ts). The server keeps no past
// seasons, so the card leaves them out; the series lines' points are their count by their value.
import { coachLegalNameOf } from "../../../shared/legalNames";
import { PERSON_ROLES } from "../../rift";
import { coachSeriesLoss, coachSeriesWin, comingRowsOf, headOf, heldKeys, historyTitle, outcomeOf, playedRowsOf, seasonLinesOf, STRIP, teammatesOf, weekRowsOf } from "../../server/card";
import { clockOf, wordsOf } from "../../server/games";
import { newsLine } from "../../server/news";
import type { CardReads } from "../../server/useCard";
import type { CoachCardData, CoachWeek, RosterRow } from "./types";
import { coachesOf } from "./words";

/** This week's series of his team's, each game with the lines it scored. */
function thisWeekOf({ week, schedule, pick, zone }: CardReads): CoachWeek {
  const { rows, total } = weekRowsOf(week, schedule.gameweek, pick, zone);
  return {
    week: schedule.gameweek,
    total,
    seriesWon: coachSeriesWin,
    seriesLost: coachSeriesLoss,
    series: rows.map((row) => {
      if (row.state === "upcoming") return row;
      const games = (row.pick?.games ?? []).map((game) => ({
        game: game.game,
        lines: wordsOf(game),
        points: game.points,
        counts: game.counted,
        ...(game.live ? { clock: clockOf(game.lengthSeconds) } : { result: outcomeOf(game) }),
      }));
      const result = row.pick?.coachResult;
      return { id: row.id, day: row.day, opponent: row.opponent, score: row.score, state: row.state, games, points: row.pick?.points ?? 0, ...(result !== undefined && { result }) };
    }),
  };
}

/** His team's players, in role order and the dearest first in a role; yours marked. */
function rosterOf({ stats, pick, mine }: CardReads): RosterRow[] {
  const yours = heldKeys(mine);
  return teammatesOf(stats, pick.teamId)
    .sort((a, b) => PERSON_ROLES.indexOf(a.role) - PERSON_ROLES.indexOf(b.role) || b.priceM - a.priceM)
    .flatMap(({ key, id, role, name, priceM, points, ownedPct }) => (role === "coach" ? [] : [{ id, role, name, priceM, points, ownedPct, ...(yours.has(key) && { mine: true }) }]));
}

export function coachCardOf(reads: CardReads): CoachCardData {
  const { stats, schedule, pick, news, transfers, zone } = reads;
  const head = headOf(stats, pick);
  const played = playedRowsOf({ ...reads, coach: true }, zone);
  const coming = comingRowsOf(reads, zone);
  const line = newsLine(news, pick);
  const legalName = coachLegalNameOf(head.name);
  return {
    team: head.team,
    name: head.name,
    ...(legalName !== undefined && { legalName }),
    ...(line && { news: line }),
    priceM: head.priceM,
    priceMove: head.moveM,
    ownedPct: head.ownedPct,
    ownedPlace: head.ownedPlace,
    ...(transfers && { transfers }),
    season: {
      points: head.season.points,
      place: head.season.place,
      field: coachesOf(head.season.field),
      games: head.season.games,
      lines: seasonLinesOf(head),
    },
    past: played.slice(-STRIP),
    next: coming.slice(0, STRIP),
    week: thisWeekOf(reads),
    fixtures: coming.length > 0 ? coming : undefined,
    history: played.length > 0 ? { competition: historyTitle(schedule), rows: [...played].reverse(), pastSeasons: [] } : undefined,
    roster: rosterOf(reads),
  };
}
