// The server's reads as the player card (#891): his own figures for any priced player, never another's card.
// Pure, so it is tested without a deployment. The server keeps no past seasons, legal name, photo, K/D/A by
// series, results by champion or the week's transfers, so the card leaves them out.
import { pickKey, type Pick as SquadPick } from "../../../convex/squads/squad";
import { NONE } from "../../parts";
import { rankedAmong } from "../../rift";
import { comingRowsOf, headOf, historyTitle, outcomeOf, playedRowsOf, seasonLinesOf, STRIP, weekRowsOf } from "../../server/card";
import { clockOf } from "../../server/games";
import { newsLine } from "../../server/news";
import type { ShownWeek } from "../../server/liveWeek";
import { pageId } from "../../server/week";
import { scoredWeek, type MyWeek } from "../../server/myPoints";
import type { CardReads } from "../../server/useCard";
import type { WeekFigures } from "../../server/weekFigures";
import type { CardGame, CardWeek, ChampionRow, PlayerCardData } from "./card";

/** Your Captain's line: his multiplier, his points with it, and what Captains averaged. */
export interface CaptainWeek {
  by: number;
  points: number;
  average: number | null;
}

/** The Captain's line of a pick's card, from your own team in the week shown, as Points scores it; none where he isn't
 *  your Captain, or has played no game yet. */
export function captainWeekOf(week: MyWeek, games: ShownWeek, figures: WeekFigures | null, pick: SquadPick): CaptainWeek | undefined {
  const { starters, bench } = scoredWeek(week, games);
  const mine = [...starters, ...bench].find((one) => pickKey(one.pick) === pickKey(pick));
  if (!mine?.captain || mine.by === undefined || mine.points === undefined) return undefined;
  return { by: mine.by, points: mine.points, average: figures?.captain ?? null };
}

/** This week's series of his team's, each game with its champion, K/D/A and points. */
function thisWeekOf({ week, schedule, pick, zone }: CardReads, captain?: CaptainWeek): CardWeek {
  const { rows, total } = weekRowsOf(week, schedule.gameweek, pick, zone);
  return {
    week: schedule.gameweek,
    total: captain?.points ?? total,
    ...(captain && { captain: captain.by, captainsAverage: captain.average }),
    series: rows.map((row) => {
      if (row.state === "upcoming") return row;
      const games = (row.pick?.games ?? []).map((game): CardGame => ({
        game: game.game,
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

export function playerCardOf(reads: CardReads, captain?: CaptainWeek): PlayerCardData {
  const { stats, schedule, pick, news, now, zone } = reads;
  const head = headOf(stats, pick);
  if (head.role === "coach") throw new Error(`${pickKey(pick)} is a coach, whose card is the coach card.`);
  const played = playedRowsOf({ ...reads, coach: false }, zone);
  const coming = comingRowsOf(schedule, pick, now, zone);
  const line = newsLine(news, pick);
  return {
    id: pageId(pick),
    name: head.name,
    ...(pick.nationality !== undefined && { nationality: pick.nationality }),
    role: head.role,
    team: head.team,
    ...(line && { news: line }),
    season: {
      points: head.season.points,
      place: head.season.place,
      field: rankedAmong(head.season.field, head.role),
      games: head.season.games,
      lines: seasonLinesOf(head),
    },
    priceM: head.priceM,
    priceMove: head.moveM,
    ownedPct: head.ownedPct,
    ownedPlace: head.ownedPlace,
    past: played.slice(-STRIP),
    next: coming.slice(0, STRIP),
    thisWeek: thisWeekOf(reads, captain),
    fixtures: coming.length > 0 ? coming : undefined,
    history: played.length > 0 ? { competition: historyTitle(schedule), rows: [...played].reverse(), pastSeasons: [] } : undefined,
    champions: championsOf(reads),
  };
}
