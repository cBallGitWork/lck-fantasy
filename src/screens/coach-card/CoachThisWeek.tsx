import { Crest, cx, DOT, gameNo, GoLink, NONE, pointsOf, seriesResult, signed, Strip, Time, VERSUS, weekName } from "../../parts";
import { seriesGo } from "../../paths";
import type { CoachWeek, PlayedSeries, WeekGame, WeekSeries } from "./types";
import { seriesIfs, WORDS } from "./words";

const isPlayed = (s: WeekSeries): s is PlayedSeries => s.state !== "upcoming";

/**
 * This week (approved/coach-card/, What binds 4): the week's strip with its total, then each series: its head, opening
 * its page, a row a game with the lines it scored, and the series' own row. The strip carries the Live tag. A series
 * not yet started shows its time and — for points, and the week is — until his team's first series starts (spec/12).
 */
export function CoachThisWeek({ week }: { week: CoachWeek }) {
  return (
    <div className="coach-card__week">
      <Strip className="coach-card__strip">
        <span className="full-card__label">{weekName(week.week)}</span>
        <b className="num">{week.series.some(isPlayed) ? pointsOf(week.total) : NONE}</b>
      </Strip>
      {week.series.map((s) => (
        <section key={s.id} className="coach-card__series">
          <SeriesHead s={s} />
          {isPlayed(s) && <Games s={s} week={week} />}
        </section>
      ))}
    </div>
  );
}

/** A series' head: the day, the other side, the result or your time, his points. */
function SeriesHead({ s }: { s: WeekSeries }) {
  return (
    <h2>
      <GoLink go={seriesGo(s.id)} className="coach-card__series-head">
        <span className="coach-card__day">{s.day}</span>
        <span className="full-card__versus coach-card__versus">
          {VERSUS} <Crest team={s.opponent} size="crestCell" /> <b className="hover-line">{s.opponent}</b>
        </span>
        <span className="coach-card__result num">{isPlayed(s) ? seriesResult(s.score, s.state === "live") : <Time local={s.local} />}</span>
        <b className="coach-card__series-points num">{isPlayed(s) ? pointsOf(s.points) : NONE}</b>
      </GoLink>
    </h2>
  );
}

/** A series' games under their heads, then the series' own row. */
function Games({ s, week }: { s: PlayedSeries; week: CoachWeek }) {
  const [label, points] = seriesRow(s, week);
  return (
    <table className="coach-card__games">
      <thead>
        <tr>
          <th scope="col" colSpan={2}>
            {WORDS.game}
          </th>
          <th scope="col">{WORDS.scored}</th>
          <th scope="col" className="coach-card__points">
            {WORDS.pts}
          </th>
        </tr>
      </thead>
      <tbody>
        {s.games.map((game, i) => (
          <GameRow key={i} no={i + 1} game={game} />
        ))}
        <tr>
          <td colSpan={3} className="coach-card__series-row">
            {label}
          </td>
          <td className="coach-card__points num">{points}</td>
        </tr>
      </tbody>
    </table>
  );
}

/** A game: `G1`, `W` or `L` on a quiet square, the lines it scored (the clock while it is live), its points. A dropped game is in quiet ink. */
function GameRow({ no, game }: { no: number; game: WeekGame }) {
  return (
    <tr className={cx(!game.counts && "coach-card__dropped")}>
      <td className="coach-card__game-no">{gameNo(no)}</td>
      <td className="coach-card__game-result">{game.result && <span className="coach-card__square">{game.result}</span>}</td>
      <td className="coach-card__scored">{game.clock ?? (game.lines.length > 0 ? game.lines.join(DOT) : NONE)}</td>
      <td className="coach-card__points num">{pointsOf(game.points)}</td>
    </tr>
  );
}

/** The series' own row: `Series win +3`, `Series loss −1`; while it is live, both. */
function seriesRow({ state, score }: PlayedSeries, { seriesWon, seriesLost }: CoachWeek): [label: string, points: string] {
  if (state === "live") return [seriesIfs(signed(seriesWon), signed(seriesLost)), NONE];
  return score[0] > score[1] ? [WORDS.seriesWon, signed(seriesWon)] : [WORDS.seriesLost, signed(seriesLost)];
}
