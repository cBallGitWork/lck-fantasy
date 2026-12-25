// The server's reads as the player card (#891): his own figures for any priced player, never another's card.
// Pure, so it is tested without a deployment. The server keeps no news, past seasons, legal name, photo, K/D/A by
// series, points by line, results by champion or the week's transfers, so the card leaves them out.
import { pickKey } from "../../../convex/squads/squad";
import { NONE } from "../../parts";
import { rankedAmong } from "../../rift";
import { comingRowsOf, headOf, historyTitle, outcomeOf, playedRowsOf, STRIP, weekRowsOf } from "../../server/card";
import { clockOf } from "../../server/games";
import type { CardReads } from "../../server/useCard";
import type { CardGame, CardWeek, ChampionRow, PlayerCardData } from "./card";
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

/** Each champion he has played and his games on it; none before his first series is counted. */
function championsOf({ stored }: CardReads): ChampionRow[] | undefined {
  const games = new Map<string, number>();
  for (const champion of stored.flatMap((series) => series.champions)) games.set(champion, (games.get(champion) ?? 0) + 1);
  return games.size > 0 ? [...games].map(([champion, count]) => ({ champion, games: count })) : undefined;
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
    past: played.slice(-STRIP),
    next: coming.slice(0, STRIP),
    thisWeek: thisWeekOf(reads),
    fixtures: coming.length > 0 ? coming : undefined,
    history: played.length > 0 ? { competition: historyTitle(schedule), rows: [...played].reverse(), pastSeasons: [] } : undefined,
    champions: championsOf(reads),
  };
}
