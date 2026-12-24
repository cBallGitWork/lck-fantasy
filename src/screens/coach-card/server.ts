// The server's reads as the coach card (#891): any priced coach's own figures, by his team's code. Pure, so it is
// tested without a deployment. The server keeps no news, past seasons, legal name or the week's transfers, nor
// points by game line, so the card leaves them out; the series lines' points are their count by their value.
import { pickKey } from "../../../convex/squads/squad";
import { REGION_SEASON, SEASON_DATA } from "../../../shared/region";
import { bestOf } from "../../parts";
import { PERSON_ROLES } from "../../rift";
import { comingRowsOf, headOf, heldKeys, outcomeOf, playedRowsOf, STRIP, teammatesOf, weekRowsOf } from "../../server/card";
import { clockOf, wordsOf } from "../../server/games";
import type { CardReads } from "../../server/useCard";
import { splitName } from "../../server/week";
import type { CoachCardData, CoachWeek, RosterRow } from "./types";
import { LINE_NAMES, WORDS } from "./words";

/** The series line's values, held per competition (spec/05). */
const { coachSeriesWin, coachSeriesLoss } = SEASON_DATA.settings.scoring.series;

/** This week's series of his team's, each game with the lines it scored. */
function thisWeekOf({ week, schedule, pick, zone }: CardReads): CoachWeek {
  const { rows, total } = weekRowsOf(week, pick.teamId, pickKey(pick), zone);
  return {
    week: schedule.gameweek,
    total,
    seriesWon: coachSeriesWin,
    seriesLost: coachSeriesLoss,
    series: rows.map((row) => {
      if (row.state === "upcoming") return row;
      const games = (row.pick?.games ?? []).map((game) => ({
        lines: wordsOf(game),
        points: game.points,
        counts: game.counted,
        ...(game.live ? { clock: clockOf(game.lengthSeconds) } : { result: outcomeOf(game) }),
      }));
      return { id: row.id, day: row.day, opponent: row.opponent, score: row.score, state: row.state, games, points: row.pick?.points ?? 0 };
    }),
  };
}

/** His team's players, in role order and the dearest first in a role; yours marked. */
function rosterOf({ stats, pick, mine }: CardReads): RosterRow[] {
  const yours = heldKeys(mine);
  return teammatesOf(stats, pick.teamId)
    .sort((a, b) => PERSON_ROLES.indexOf(a.role) - PERSON_ROLES.indexOf(b.role) || b.priceM - a.priceM)
    .flatMap(({ key, role, name, priceM, points, ownedPct }) => (role === "coach" ? [] : [{ role, name, priceM, points, ownedPct, ...(yours.has(key) && { mine: true }) }]));
}

export function coachCardOf(reads: CardReads, id: string): CoachCardData {
  const { stats, schedule, pick, now, zone } = reads;
  const head = headOf(stats, pick);
  const { games, series, seriesWon, lines } = head.season;
  const played = playedRowsOf({ ...reads, coach: true }, zone);
  const coming = comingRowsOf(schedule, pick.teamId, now, zone);
  return {
    head: { id, team: head.team, name: head.name },
    meta: { priceM: head.priceM, moveM: head.moveM, form: head.form, formRank: head.formPlace, ownedPct: head.ownedPct, ownedRank: head.ownedPlace },
    season: {
      points: head.season.points,
      rank: head.season.place,
      of: head.season.field,
      games,
      lines: [
        ...Object.entries(LINE_NAMES).map(([key, name]) => ({ name, total: lines[key] ?? 0, points: null })),
        { name: WORDS.seriesWon, total: seriesWon, points: seriesWon * coachSeriesWin, series: true },
        { name: WORDS.seriesLost, total: series - seriesWon, points: (series - seriesWon) * coachSeriesLoss, series: true },
      ],
    },
    past: played.slice(-STRIP).map(({ id: series, week, day, opponent, points, live }) => ({ id: series, week, day, opponent, points, ...(live && { live }) })),
    next: coming.slice(0, STRIP),
    week: thisWeekOf(reads),
    fixtures: coming.map(({ bestOf: length, ...row }) => ({ ...row, ...(length !== undefined && { format: bestOf(length) }) })),
    history: {
      competition: `${splitName(schedule.split)} ${REGION_SEASON.year}`,
      rows: [...played].reverse(),
      past: [],
    },
    roster: rosterOf(reads),
  };
}
