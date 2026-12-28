import { CARD_WORDS, CardGames, CardWeek, CardWeekSeries, eoOf, pct, pointsOf, sum } from "../../parts";
import type { CardWeek as Week, PlayedSeries, WeekSeries } from "./card";
import { captainSum, WORDS } from "./words";

/** A series' points: the games that count. */
const seriesPoints = (s: PlayedSeries) => sum(s.games.filter((g) => g.counts).map((g) => g.points));

const isPlayed = (s: WeekSeries): s is PlayedSeries => s.state !== "upcoming";

/** The games' columns between a game's result and its points. */
const HEADS = [
  { head: WORDS.champion, className: "card-week__lead" },
  { head: CARD_WORDS.kda, className: "card-week__kda num" },
];

/**
 * This week, as the coach card's: the week's band with his total, his effective ownership for the week before it (Craig,
 * 9 Dec 2026) and your Captain's working; each series with its games, champion, K/D/A and points; on your Captain's what
 * Captains averaged. The strip over the tabs carries the Live tag. A series not yet started shows its time and — for
 * points, and the total is — until his first game (spec/12).
 */
export function ThisWeek({ week }: { week: Week }) {
  const played = week.series.filter(isPlayed);
  const started = played.some((s) => s.games.length > 0);
  const beside = (
    <>
      {week.eoPct !== undefined && <span>{eoOf(pct(week.eoPct))}</span>} {started && week.captain !== undefined && <span>{captainSum(sum(played.map(seriesPoints)), week.captain)}</span>}
    </>
  );
  return (
    <CardWeek week={week.week} total={started ? week.total : undefined} beside={beside}>
      {week.series.map((s) => (
        <CardWeekSeries key={s.id} s={s} points={isPlayed(s) ? seriesPoints(s) : undefined}>
          {isPlayed(s) && (
            <CardGames
              first={WORDS.game}
              heads={HEADS}
              games={s.games.map(({ game, outcome, counts, points, champion, clock, kda }) => ({
                game,
                result: outcome,
                counts,
                points,
                cells: [
                  <>
                    {champion} {clock !== undefined && <span className="full-card__quiet num">{clock}</span>}
                  </>,
                  kda,
                ],
              }))}
            />
          )}
        </CardWeekSeries>
      ))}
      {week.captain !== undefined && typeof week.captainsAverage === "number" && (
        <p className="player-card__averaged">
          <span>{WORDS.captainsAveraged}</span> <b className="num">{pointsOf(week.captainsAverage)}</b>
        </p>
      )}
    </CardWeek>
  );
}
