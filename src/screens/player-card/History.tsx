import { Crest, GoLink, money, perGame, pointsOf, result, sum, Table, VERSUS, weekName } from "../../parts";
import { seriesGo } from "../../paths";
import type { CardHistory, HistoryRow } from "./card";
import { WORDS } from "./words";

/** A week's band, then each of its series. */
type Line = { week: number; band: { priceM: number; points: number } } | { week: number; series: HistoryRow };

const lineKey = (line: Line) => ("band" in line ? `week-${line.week}` : line.series.id);

/** The table's lines, oldest first: a band a week, with that week's price and his own total, then a row a series in the order played. */
function linesOf(rows: readonly HistoryRow[]): Line[] {
  const oldestFirst = [...rows].reverse();
  return oldestFirst.flatMap((row, i): Line[] => {
    const series: Line = { week: row.week, series: row };
    if (oldestFirst[i - 1]?.week === row.week) return [series];
    const points = sum(rows.filter((r) => r.week === row.week).map((r) => r.points));
    return [{ week: row.week, band: { priceM: row.priceM, points } }, series];
  });
}

/**
 * History (approved/player-card/, What binds 8 and 9): every series this season, oldest first, the strip's among them.
 * A week is a band, its price and its total (his own points, never the Captain's) shown once; under it a row a series,
 * each opening its page. Then past seasons scored by Flol, newest first, in the same columns.
 */
export function History({ history }: { history: CardHistory }) {
  return (
    <div className="player-card__history">
      <h2 className="player-card__title">{history.competition}</h2>
      <Table
        own="player-card__table"
        label={history.competition}
        rows={linesOf(history.rows)}
        rowKey={lineKey}
        rowClass={(line) => ("band" in line ? "player-card__band" : "player-card__series-row")}
        columns={[
          {
            key: "series",
            head: WORDS.series,
            headClass: "player-card__col-series",
            cell: (line) =>
              "band" in line ? (
                <span className="player-card__label">{weekName(line.week)}</span>
              ) : (
                <GoLink go={seriesGo(line.series.id)} className="player-card__series">
                  <span className="player-card__day">{line.series.day}</span>
                  <span className="player-card__versus">
                    {VERSUS} <Crest team={line.series.opponent} size="crestCell" /> <b className="hover-line">{line.series.opponent}</b>
                  </span>
                </GoLink>
              ),
          },
          { key: "result", head: WORDS.result, className: "player-card__grow", headClass: "player-card__grow", cell: (line) => "series" in line && result(line.series.score) },
          { key: "games", head: WORDS.games, figure: true, className: "player-card__quiet", headClass: "player-card__col-games player-card__quiet", cell: (line) => "series" in line && line.series.games },
          { key: "kda", head: WORDS.kda, figure: true, headClass: "player-card__col-kda", cell: (line) => "series" in line && line.series.kda },
          {
            key: "price",
            head: "",
            figure: true,
            className: "player-card__aside player-card__quiet",
            headClass: "player-card__col-aside player-card__aside",
            cell: (line) => "band" in line && <span className="player-card__week-price">{money(line.band.priceM)}</span>,
          },
          { key: "points", head: WORDS.pts, figure: true, className: "player-card__pts", headClass: "player-card__col-pts", cell: (line) => pointsOf("band" in line ? line.band.points : line.series.points) },
        ]}
      />
      <h2 className="player-card__title">
        {WORDS.pastSeasons} <span className="player-card__note">{WORDS.scoredBy}</span>
      </h2>
      <Table
        own="player-card__table player-card__past"
        label={WORDS.pastSeasons}
        rows={history.pastSeasons}
        rowKey={(s) => s.name}
        columns={[
          { key: "season", head: WORDS.season, className: "player-card__name player-card__grow", headClass: "player-card__col-series player-card__grow", cell: (s) => s.name },
          { key: "gap", head: "", className: "player-card__gap", headClass: "player-card__gap", cell: () => null },
          { key: "games", head: WORDS.games, figure: true, className: "player-card__quiet", headClass: "player-card__col-games player-card__quiet", cell: (s) => s.games },
          { key: "kda", head: WORDS.kda, figure: true, headClass: "player-card__col-kda", cell: (s) => s.kda },
          { key: "perGame", head: WORDS.perGame, figure: true, className: "player-card__quiet", headClass: "player-card__col-aside player-card__quiet player-card__wraps", cell: (s) => perGame(s.points, s.games) },
          { key: "points", head: WORDS.pts, figure: true, className: "player-card__pts", headClass: "player-card__col-pts", cell: (s) => pointsOf(s.points) },
        ]}
      />
    </div>
  );
}
