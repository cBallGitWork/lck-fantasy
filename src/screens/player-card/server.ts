// The server's reads as the player card (#891): his own figures for any priced player, never another's card.
// Pure, so it is tested without a deployment. The server keeps no news, past seasons, legal name, photo, K/D/A by
// series, points by line or the week's transfers, so the card leaves them out.
import { pickKey } from "../../../convex/squads/squad";
import { REGION_SEASON } from "../../../shared/region";
import { NONE } from "../../parts";
import { rankedAmong } from "../../rift";
import { comingRowsOf, headOf, outcomeOf, playedRowsOf, STRIP, weekRowsOf } from "../../server/card";
import { clockOf } from "../../server/games";
import type { CardReads } from "../../server/useCard";
import { splitName } from "../../server/week";
import type { CardGame, CardWeek, PlayerCardData } from "./card";
import { LINE_NAMES } from "./words";

/** This week's series of his team's, each game with its champion, K/D/A and points. */
function thisWeekOf({ week, schedule, pick, zone }: CardReads): CardWeek {
  const { rows, total } = weekRowsOf(week, pick.teamId, pickKey(pick), zone);
  return {
    week: schedule.gameweek,
    total,
    series: rows.map((row) => {
      if (row.state === "upcoming") return row;
      const games = (row.pick?.games ?? []).map((game): CardGame => ({
        champion: game.player?.champion ?? NONE,
        kda: game.player ? game.player.kda.join("/") : NONE,
        points: game.points,
        counts: game.counted,
        ...(game.live ? { clock: clockOf(game.lengthSeconds) } : { outcome: outcomeOf(game) }),
      }));
      return { id: row.id, day: row.day, opponent: row.opponent, score: row.score, state: row.state, games };
    }),
  };
}

export function playerCardOf(reads: CardReads): PlayerCardData {
  const { stats, schedule, pick, now, zone } = reads;
  const head = headOf(stats, pick);
  if (head.role === "coach") throw new Error(`${pickKey(pick)} is a coach, whose card is the coach card.`);
  const played = playedRowsOf({ ...reads, coach: false }, zone);
  const coming = comingRowsOf(schedule, pick.teamId, now, zone);
  return {
    name: head.name,
    role: head.role,
    team: head.team,
    season: {
      points: head.season.points,
      place: head.season.place,
      field: rankedAmong(head.season.field, head.role),
      games: head.season.games,
      lines: Object.entries(LINE_NAMES).map(([key, line]) => ({ line, total: head.season.lines[key] ?? 0, points: null })),
    },
    priceM: head.priceM,
    priceMove: head.moveM,
    form: head.form,
    formPlace: head.formPlace,
    ownedPct: head.ownedPct,
    ownedPlace: head.ownedPlace,
    past: played.slice(-STRIP).map(({ id, week, day, opponent, points, live }) => ({ id, week, day, opponent, points, ...(live && { live }) })),
    next: coming.slice(0, STRIP),
    thisWeek: thisWeekOf(reads),
    fixtures: coming,
    history: {
      competition: `${splitName(schedule.split)} ${REGION_SEASON.year}`,
      rows: played
        .filter((row) => !row.live)
        .reverse()
        .map(({ id, week, day, opponent, score, games, priceM, points }) => ({ id, week, day, opponent, score, games, priceM, points, kda: null })),
      pastSeasons: [],
    },
  };
}
