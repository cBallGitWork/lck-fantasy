import { Fragment, useId, useState } from "react";
import { against, Crest, cx, DOT, gameNo, GoLink, LiveMark, NONE, pointsOf, PointsTile, ResultSquare, RowArrow, SeriesOutcome, signed, Time, usePhone } from "../../parts";
import { seriesGo } from "../../paths";
import "./PointsSeries.css";
import type { PointsGame, PointsSeries } from "./types";
import { kdaLine, WORDS } from "./words";

/** The small arrow that ends a row that goes somewhere, on a phone; `opens` points down, on one that opens under itself. */
export const Arrow = ({ opens = false }: { opens?: boolean }) => (
  <RowArrow way={opens ? "down" : "right"} className={cx("points__arrow", opens && "points__arrow--opens")} />
);

/**
 * What a series' head says (What binds 5 and 14): day, the opponent's crest, `v HLE ›`, the result
 * (`W 2–1`, the W or L on its square, the score in plain ink), its points at the right. Live, the mark and the score so far; still to come, its time and a dash.
 */
function SeriesFacts({ s, opens }: { s: PointsSeries; opens?: boolean }) {
  return (
    <>
      <span className="points__small">{s.day}</span>
      <Crest team={s.opponent} size="crestCell" />
      <span className="arrow-link points__series-go">
        {against([s.opponent])}
        <span className="points__series-mark" aria-hidden="true">
          {" ›"}
        </span>
      </span>
      {s.state === "next" ? (
        <span className="points__series-result">
          <Time local={s.local} />
        </span>
      ) : (
        <span className="points__series-result num">
          {s.state === "live" && <LiveMark />} <SeriesOutcome s={s.score} live={s.state === "live"} />
        </span>
      )}
      <PointsTile series off={s.state === "next"} className="points__series-points">
        {s.state === "next" ? NONE : pointsOf(s.points)}
      </PointsTile>
      <Arrow opens={opens} />
    </>
  );
}

/** A series' head as the tap to its Series page. */
const SeriesHead = ({ s }: { s: PointsSeries }) => (
  <GoLink go={seriesGo(s.id)} className="points__series-head">
    <SeriesFacts s={s} />
  </GoLink>
);

/** A game: `G1`, `W` or `L` on its square, the champion, `8/1/7` (a coach has neither), what each scoring line was worth (`Kills +2 · Deaths −1`), its points. A dropped game is in quiet ink, all but its square. */
function GameRow({ g, coach, counts }: { g: PointsGame; coach: boolean; counts: boolean }) {
  return (
    <div className={cx("points__game", coach && "points__game--coach", !(counts && g.counted) && "points__game--dropped")}>
      <span className="points__game-no">{gameNo(g.game)}</span>
      {g.won === undefined ? (
        <span className="points__game-live">
          <LiveMark bare />
        </span>
      ) : g.won === null ? (
        <span />
      ) : (
        <ResultSquare won={g.won} />
      )}
      {!coach && (
        <>
          <b className="points__game-champion">
            {g.champion} {g.clock && <span className="points__game-clock num">{g.clock}</span>}
          </b>
          <span className="points__game-kda num">{g.kda && kdaLine(g.kda)}</span>
        </>
      )}
      <span className="points__game-lines">
        {coach && g.clock && <span className="points__game-clock num">{g.clock} </span>}
        {g.lines.map(({ word, points }, i) => (
          <Fragment key={word}>
            {i > 0 && DOT}
            <span className="points__game-line">
              {word} <b className="num">{signed(points)}</b>
            </span>
          </Fragment>
        ))}
      </span>
      <PointsTile off={!(counts && g.counted)} className="points__game-points">
        {pointsOf(g.points)}
      </PointsTile>
    </div>
  );
}

interface SeriesProps {
  s: PointsSeries;
  coach: boolean;
  counts: boolean;
}

/** A series' games, on a phone with the heads over them, a game a row; the coach's end with `Series win +3` or `Series loss −1`. */
function Games({ s, coach, counts, heads = true }: SeriesProps & { heads?: boolean }) {
  if (s.state === "next") return null;
  return (
    <>
      {heads && (
        <div className={cx("points__game points__game--heads points__small", coach && "points__game--coach")}>
          <span className="points__game-first">{WORDS.game}</span>
          {!coach && <span>{WORDS.kda}</span>}
          <span className="points__game-points">{WORDS.pts}</span>
        </div>
      )}
      {s.games.map((g) => (
        <GameRow key={g.game} g={g} coach={coach} counts={counts} />
      ))}
      {s.coachResult !== undefined && (
        <div className={cx("points__game points__game--result", !counts && "points__game--dropped")}>
          <b>{s.coachResult > 0 ? WORDS.seriesWin : WORDS.seriesLoss}</b>
          <PointsTile off={!counts} className="points__game-points">
            {signed(s.coachResult)}
          </PointsTile>
        </div>
      )}
    </>
  );
}

/** A series and its games, under a player's own row on a phone (What binds 14). */
export function Series(series: SeriesProps) {
  return (
    <div className="points__series">
      <SeriesHead s={series.s} />
      <div className="points__series-games">
        <Games {...series} />
      </div>
    </div>
  );
}

/**
 * A series in the week at the page's side (What binds 5): its head on a strip over its games. On a phone, under the Rift, it
 * is a row, shut, that opens its games (What binds 22); one still to come has none to open.
 */
export function SeriesBlock(series: Omit<SeriesProps, "counts">) {
  const phone = usePhone();
  const [open, setOpen] = useState(false);
  if (phone && series.s.state !== "next") return <SeriesFold {...series} open={open} onToggle={() => setOpen(!open)} />;
  return (
    <div className="points__series">
      <SeriesHead s={series.s} />
      <div className="points__series-games">
        <Games {...series} counts heads={false} />
      </div>
    </div>
  );
}

/** A phone's row for a series, which says whether its games are open. */
export function SeriesFold({ s, coach, open, onToggle }: Omit<SeriesProps, "counts"> & { open: boolean; onToggle: () => void }) {
  const gamesId = useId();
  return (
    <div className="points__series">
      <button type="button" className="points__series-head points__series-head--opens key-bare" aria-expanded={open} aria-controls={gamesId} onClick={onToggle}>
        <SeriesFacts s={s} opens />
      </button>
      <div id={gamesId} className="points__series-games" hidden={!open}>
        <Games s={s} coach={coach} counts />
      </div>
    </div>
  );
}
