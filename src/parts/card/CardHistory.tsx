import { sum } from "../../../shared/sum";
import { seriesGo } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { Crest } from "../display/Crest";
import { Table } from "../display/Table";
import { LiveTag } from "../display/Tag";
import { orNone, perGame, pointsOf, seriesResult } from "../text/figures";
import { money } from "../text/money";
import { CARD_WORDS, HEADS, VERSUS, weekName } from "../words";
import type { CardPastSeason, CardSeasons, CardSeries } from "./types";

/** A week's band, then each of its series. */
type Line = { week: number; band: { priceM: number | null; points: number } } | { week: number; series: CardSeries };

const lineKey = (line: Line) => ("band" in line ? `week-${line.week}` : line.series.id);

/** The table's lines, oldest first: a band a week, with that week's price and his own total, then a row a series in the order played. */
function linesOf(rows: readonly CardSeries[]): Line[] {
  const oldestFirst = [...rows].reverse();
  return oldestFirst.flatMap((row, i): Line[] => {
    const series: Line = { week: row.week, series: row };
    if (oldestFirst[i - 1]?.week === row.week) return [series];
    const points = sum(rows.filter((r) => r.week === row.week).map((r) => r.points));
    return [{ week: row.week, band: { priceM: row.priceM, points } }, series];
  });
}

/** `W 2–0`; the score so far and the tag while it is played. */
function Outcome({ series }: { series: CardSeries }) {
  return (
    <>
      {seriesResult(series.score, series.live ?? false)}
      {series.live && (
        <>
          {" "}
          <LiveTag />
        </>
      )}
    </>
  );
}

/**
 * History (approved/player-card/, What binds 8 and 9): every series this season, oldest first, the strip's among them.
 * A week is a band, its price and its total (his own points, never the Captain's) shown once; under it a row a series,
 * each opening its page; one being played is tagged Live. `kda`, a player's own column, drawn where some series has one.
 * Then past seasons.
 */
export function CardHistory({ history, kda = false }: { history: CardSeasons; kda?: boolean }) {
  return (
    <div className="full-card__history">
      <h2 className="full-card__title">{history.competition}</h2>
      <Table
        own="full-card__table"
        label={history.competition}
        rows={linesOf(history.rows)}
        rowKey={lineKey}
        rowClass={(line) => ("band" in line ? "full-card__band" : "full-card__series-row")}
        columns={[
          {
            key: "series",
            head: HEADS.series,
            headClass: "full-card__col-series",
            cell: (line) =>
              "band" in line ? (
                <span className="full-card__label">{weekName(line.week)}</span>
              ) : (
                <GoLink go={seriesGo(line.series.id)} className="full-card__series">
                  <span className="full-card__day">{line.series.day}</span>
                  <span className="full-card__versus">
                    {VERSUS} <Crest team={line.series.opponent} size="crestCell" /> <b className="hover-line">{line.series.opponent}</b>
                  </span>
                </GoLink>
              ),
          },
          { key: "result", head: CARD_WORDS.result, className: "full-card__grow", headClass: "full-card__grow", cell: (line) => "series" in line && <Outcome series={line.series} /> },
          { key: "games", head: HEADS.games, figure: true, className: "full-card__quiet", headClass: "full-card__col-games full-card__quiet", cell: (line) => "series" in line && line.series.games },
          ...(kda && history.rows.some((row) => row.kda !== undefined) ? [{ key: "kda", head: CARD_WORDS.kda, figure: true, headClass: "full-card__col-kda", cell: (line: Line) => "series" in line && line.series.kda }] : []),
          {
            key: "price",
            head: "",
            figure: true,
            className: "full-card__aside full-card__quiet",
            headClass: "full-card__col-aside full-card__aside",
            cell: (line) => "band" in line && <span className="full-card__week-price">{orNone(line.band.priceM, money)}</span>,
          },
          { key: "points", head: HEADS.pts, figure: true, className: "full-card__pts", headClass: "full-card__col-pts", cell: (line) => pointsOf("band" in line ? line.band.points : line.series.points) },
        ]}
      />
      {history.pastSeasons.length > 0 && <PastSeasons seasons={history.pastSeasons} kda={kda} />}
    </div>
  );
}

/** Past seasons scored by Flol, newest first, in the same columns; the server holds none yet, so its cards leave them out. */
function PastSeasons({ seasons, kda }: { seasons: CardPastSeason[]; kda: boolean }) {
  return (
    <>
      <h2 className="full-card__title">
        {HEADS.pastSeasons} <span className="full-card__note">{CARD_WORDS.scoredBy}</span>
      </h2>
      <Table
        own="full-card__table full-card__past"
        label={HEADS.pastSeasons}
        rows={seasons}
        rowKey={(s) => s.name}
        columns={[
          { key: "season", head: HEADS.season, className: "full-card__name full-card__grow", headClass: "full-card__col-series full-card__grow", cell: (s) => s.name },
          { key: "gap", head: "", className: "full-card__gap", headClass: "full-card__gap", cell: () => null },
          { key: "games", head: HEADS.games, figure: true, className: "full-card__quiet", headClass: "full-card__col-games full-card__quiet", cell: (s) => s.games },
          ...(kda ? [{ key: "kda", head: CARD_WORDS.kda, figure: true, headClass: "full-card__col-kda", cell: (s: CardPastSeason) => s.kda }] : []),
          { key: "perGame", head: HEADS.perGame, figure: true, className: "full-card__quiet", headClass: "full-card__col-aside full-card__quiet full-card__wraps", cell: (s) => perGame(s.points, s.games) },
          { key: "points", head: HEADS.pts, figure: true, className: "full-card__pts", headClass: "full-card__col-pts", cell: (s) => pointsOf(s.points) },
        ]}
      />
    </>
  );
}
