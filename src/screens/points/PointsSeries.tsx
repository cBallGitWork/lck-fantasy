import { against, Crest, cx, DOT, gameNo, GoLink, LiveTag, NONE, outcome, pointsOf, seriesResult, signed, Time } from "../../parts";
import { seriesGo } from "../../paths";
import "./PointsSeries.css";
import type { PointsGame, PointsSeries } from "./types";
import { kdaLine, WORDS } from "./words";

/** The small arrow that ends a row that goes somewhere, on a phone. */
export const Arrow = () => (
  <svg className="points__arrow" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M6 3l5 5-5 5" />
  </svg>
);

/**
 * A series' head (What binds 5 and 14), the tap to its Series page: day, the opponent's crest, `v HLE ›`, the result
 * in plain ink (`W 2–1`), its points at the right. Live, the tag and the score so far; still to come, its time and a dash.
 */
function SeriesHead({ s }: { s: PointsSeries }) {
  return (
    <GoLink go={seriesGo(s.id)} className="points__series-head">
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
          {s.state === "live" && <LiveTag />} {seriesResult(s.score, s.state === "live")}
        </span>
      )}
      <b className="points__series-points num">{s.state === "next" ? NONE : pointsOf(s.points)}</b>
      <Arrow />
    </GoLink>
  );
}

/** A game: `G1`, `W` or `L` on a quiet square, the champion, `8/1/7` (a coach has neither), the lines that scored, its points. A dropped game is in quiet ink. */
function GameRow({ g, coach, counts }: { g: PointsGame; coach: boolean; counts: boolean }) {
  return (
    <div className={cx("points__game", coach && "points__game--coach", !(counts && g.counted) && "points__game--dropped")}>
      <span className="points__game-no">{gameNo(g.game)}</span>
      {g.won === undefined ? (
        <span className="points__game-live">
          <LiveTag />
        </span>
      ) : (
        <span className="points__game-result">{g.won !== null && outcome(g.won)}</span>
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
        {g.lines.join(DOT)}
      </span>
      <b className="points__game-points num">{pointsOf(g.points)}</b>
    </div>
  );
}

/** A series a column (What binds 5): its head, the heads over its games, a game a row; the coach's ends with `Series win +3` or `Series loss −1`. */
export function Series({ s, coach, counts }: { s: PointsSeries; coach: boolean; counts: boolean }) {
  return (
    <div className="points__series">
      <SeriesHead s={s} />
      {s.state !== "next" && (
        <>
          <div className={cx("points__game points__game--heads points__small", coach && "points__game--coach")}>
            <span className="points__game-first">{WORDS.game}</span>
            {!coach && <span>{WORDS.kda}</span>}
            <span className="points__game-lines">{WORDS.scored}</span>
            <span className="points__game-points">{WORDS.pts}</span>
          </div>
          {s.games.map((g) => (
            <GameRow key={g.game} g={g} coach={coach} counts={counts} />
          ))}
          {s.coachResult !== undefined && (
            <div className={cx("points__game points__game--result", !counts && "points__game--dropped")}>
              <b>{s.coachResult > 0 ? WORDS.seriesWin : WORDS.seriesLoss}</b>
              <b className="points__game-points num">{signed(s.coachResult)}</b>
            </div>
          )}
        </>
      )}
    </div>
  );
}
