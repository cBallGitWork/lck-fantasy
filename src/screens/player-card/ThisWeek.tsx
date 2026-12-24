import { eoOf, gameNo, NONE, pct, pointsOf, seriesResult, seriesTitle, sum, Table, Time, weekName } from "../../parts";
import type { CardWeek, PlayedSeries, WeekSeries } from "./types";
import { captainSum } from "./words";

/** A series' points: the games that count. */
const seriesPoints = (s: PlayedSeries) => sum(s.games.filter((g) => g.counts).map((g) => g.points));

const isPlayed = (s: WeekSeries): s is PlayedSeries => s.state !== "upcoming";

/**
 * This week: each series with its score and points in its head (the strip carries its Live tag), each game with champion, K/D/A and points,
 * then the week's total, his effective ownership for the week beside it (Craig, 9 Dec 2026). A series not yet started shows its time and — for points, and the total is — until his first game (spec/12).
 */
export function ThisWeek({ week }: { week: CardWeek }) {
  const played = week.series.filter(isPlayed);
  const started = played.some((s) => s.games.length > 0);
  const raw = sum(played.map(seriesPoints));
  return (
    <div>
      {week.series.map((s) => (
        <section key={s.id}>
          <h3 className="player-card__section">
            <span>
              {seriesTitle(s.day, s.opponent)}{" "}
              <span className="player-card__quiet quiet">
                {isPlayed(s) ? seriesResult(s.score, s.state === "live") : <Time local={s.local} />}
              </span>
            </span>
            <b className="num">{isPlayed(s) ? pointsOf(seriesPoints(s)) : NONE}</b>
          </h3>
          {isPlayed(s) && (
            <Table
              own="player-card__games"
              rows={s.games.map((game, i) => ({ game, no: i + 1 }))}
              rowKey={(r) => String(r.no)}
              rowClass={(r) => (r.game.counts ? undefined : "player-card__dropped")}
              columns={[
                { key: "no", className: "player-card__quiet quiet", cell: (r) => gameNo(r.no) },
                {
                  key: "champion",
                  cell: ({ game }) => (
                    <>
                      {game.champion} <span className="player-card__quiet quiet">· {game.outcome ?? game.clock}</span>
                    </>
                  ),
                },
                { key: "kda", figure: true, cell: (r) => r.game.kda },
                { key: "points", figure: true, className: "player-card__points", cell: (r) => pointsOf(r.game.points) },
              ]}
            />
          )}
        </section>
      ))}
      <Table
        own="player-card__games player-card__total"
        rows={[week]}
        rowKey={(w) => String(w.week)}
        columns={[
          { key: "week", cell: (w) => weekName(w.week) },
          { key: "eo", className: "player-card__quiet quiet", cell: (w) => w.eoPct !== undefined && eoOf(pct(w.eoPct)) },
          {
            key: "captain",
            figure: true,
            className: "player-card__quiet quiet",
            cell: (w) => started && w.captain !== undefined && captainSum(raw, w.captain),
          },
          { key: "total", figure: true, className: "player-card__points", cell: (w) => (started ? pointsOf(w.total) : NONE) },
        ]}
      />
    </div>
  );
}
