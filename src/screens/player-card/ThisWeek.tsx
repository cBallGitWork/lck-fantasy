import { eoOf, gameNo, NONE, pct, pointsOf, seriesResult, seriesTitle, sum, Table, Time, weekName } from "../../parts";
import type { CardWeek, PlayedSeries, WeekSeries } from "./types";
import { captainSum, WORDS } from "./words";

/** A series' points: the games that count. */
const seriesPoints = (s: PlayedSeries) => sum(s.games.filter((g) => g.counts).map((g) => g.points));

const isPlayed = (s: WeekSeries): s is PlayedSeries => s.state !== "upcoming";

/**
 * This week: each series with its score and points in its head (the strip carries its Live tag), each game with champion, K/D/A and points,
 * then the week's total, his effective ownership for the week beside it (Craig, 9 Dec 2026), and on your Captain's what Captains averaged. A series not yet started shows its time and — for points, and the total is — until his first game (spec/12).
 */
export function ThisWeek({ week }: { week: CardWeek }) {
  const played = week.series.filter(isPlayed);
  const started = played.some((s) => s.games.length > 0);
  const raw = sum(played.map(seriesPoints));
  return (
    <div className="player-card__week">
      {week.series.map((s) => (
        <section key={s.id}>
          <h2 className="player-card__section">
            <span>
              {seriesTitle(s.day, s.opponent)}{" "}
              <span className="full-card__quiet">
                {isPlayed(s) ? seriesResult(s.score, s.state === "live") : <Time local={s.local} />}
              </span>
            </span>
            <b className="num">{isPlayed(s) ? pointsOf(seriesPoints(s)) : NONE}</b>
          </h2>
          {isPlayed(s) && (
            <Table
              own="full-card__table player-card__games"
              rows={s.games.map((game, i) => ({ game, no: i + 1 }))}
              rowKey={(r) => String(r.no)}
              rowClass={(r) => (r.game.counts ? undefined : "player-card__dropped")}
              columns={[
                { key: "no", className: "player-card__game-no full-card__quiet", cell: (r) => gameNo(r.no) },
                {
                  key: "champion",
                  className: "full-card__grow",
                  cell: ({ game }) => (
                    <>
                      {game.champion} <span className="full-card__quiet">· {game.outcome ?? game.clock}</span>
                    </>
                  ),
                },
                { key: "kda", figure: true, className: "player-card__game-kda", cell: (r) => r.game.kda },
                { key: "points", figure: true, className: "player-card__game-pts player-card__points", cell: (r) => pointsOf(r.game.points) },
              ]}
            />
          )}
        </section>
      ))}
      <Table
        own="full-card__table player-card__games player-card__total-row"
        rows={[week]}
        rowKey={(w) => String(w.week)}
        columns={[
          { key: "week", className: "full-card__grow", cell: (w) => weekName(w.week) },
          { key: "eo", className: "full-card__quiet", cell: (w) => w.eoPct !== undefined && eoOf(pct(w.eoPct)) },
          {
            key: "captain",
            figure: true,
            className: "full-card__quiet",
            cell: (w) => started && w.captain !== undefined && captainSum(raw, w.captain),
          },
          { key: "total", figure: true, className: "player-card__points", cell: (w) => (started ? pointsOf(w.total) : NONE) },
        ]}
      />
      {week.captain !== undefined && typeof week.captainsAverage === "number" && (
        <p className="player-card__averaged">
          <span>{WORDS.captainsAveraged}</span> <b className="num">{pointsOf(week.captainsAverage)}</b>
        </p>
      )}
    </div>
  );
}
