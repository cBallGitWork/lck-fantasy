import { CardGames, CardWeek, CardWeekSeries, DOT, NONE, signed } from "../../parts";
import type { CoachWeek, PlayedSeries, WeekSeries } from "./types";
import { seriesIfs, WORDS } from "./words";

const isPlayed = (s: WeekSeries): s is PlayedSeries => s.state !== "upcoming";

/**
 * This week (approved/coach-card/, What binds 4): the week's band with its total, then each series: its head, opening
 * its page, a row a game with the lines it scored (the clock while it is live), and the series' own row. The strip
 * over the tabs carries the Live tag. A series not yet started shows its time and — for points, and the week is —
 * until his team's first series starts (spec/12).
 */
export function CoachThisWeek({ week }: { week: CoachWeek }) {
  return (
    <CardWeek week={week.week} total={week.series.some(isPlayed) ? week.total : undefined}>
      {week.series.map((s) => (
        <CardWeekSeries key={s.id} s={s} points={isPlayed(s) ? s.points : undefined}>
          {isPlayed(s) && <Games s={s} week={week} />}
        </CardWeekSeries>
      ))}
    </CardWeek>
  );
}

/** A series' games under their heads, then the series' own row. */
function Games({ s, week }: { s: PlayedSeries; week: CoachWeek }) {
  return (
    <CardGames
      first={WORDS.game}
      heads={[{ head: WORDS.scored }]}
      games={s.games.map(({ game, result, counts, points: scored, clock, lines }) => ({ game, result, counts, points: scored, cells: [clock ?? (lines.length > 0 ? lines.join(DOT) : NONE)] }))}
      last={seriesRow(s, week)}
    />
  );
}

/** The series' own row: `Series win +3`, `Series loss −1`, once that result is in his points; while it is live or
 *  level, both; none while it is over and its result not yet in. */
export function seriesRow({ state, score, result }: PlayedSeries, { seriesWon, seriesLost }: CoachWeek): [label: string, points: string] | undefined {
  if (state === "live" || score[0] === score[1]) return [seriesIfs(signed(seriesWon), signed(seriesLost)), NONE];
  if (result === undefined) return undefined;
  return [score[0] > score[1] ? WORDS.seriesWon : WORDS.seriesLost, signed(result)];
}
