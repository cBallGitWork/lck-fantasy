import { Backdrop, bestOfWords, Crest, cx, DOT, NONE, pointsOf, score as scoreText, TAG_WORD, WeekStatus } from "../../parts";
import { managerWeekGo, SCREEN_NAME } from "../../paths";
import type { LiveBug, PlayedGame, WeekTotal } from "./types";
import { gameOf, WORDS, yourWeekNamed } from "./words";

/** The live mark (plate.md, Rules 19): a dark chip, a dot and `Live`; `small` on the live game in a player's row. */
export function LiveMark({ small = false }: { small?: boolean }) {
  return <span className={cx("live__mark", small && "live__mark--small")}>{WORDS.live}</span>;
}

/** A total in three figures, a step smaller, so Average and Highest keep their room. */
const THREE_FIGURES = 100;

/** `Final` or `Not final`, one filled chip, set by the figure it speaks for (plate.md, Rules 14). */
function FinalChip({ final }: { final: boolean }) {
  return <span className="live__final">{final ? TAG_WORD.final : TAG_WORD.notFinal}</span>;
}

/** A game that is over: `Game 1`, its winner's crest where it is known, its length. */
const Played = ({ game }: { game: PlayedGame }) => (
  <span className="live__played">
    {gameOf(game.game)} {game.winner && <Crest team={game.winner} size="liveWinner" />} <b>{game.clock}</b>
  </span>
);

/**
 * The series being played (What binds 2), mirrored about its score: code, crest, the score on a lit block, crest, code;
 * then the live mark with the game, the length and the clock, and under them the games that are over.
 */
function BugNow({ bug }: { bug: LiveBug }) {
  return (
    <div className="live__series">
      <div className="live__bug">
        <b className="live__code display-face">{bug.home}</b>
        <Crest team={bug.home} size="liveCrest" />
        <b className="live__score num">{scoreText(bug.score)}</b>
        <Crest team={bug.away} size="liveCrest" />
        <b className="live__code display-face">{bug.away}</b>
      </div>
      <div className="live__games num">
        <p className="live__game">
          <LiveMark /> <span>{[gameOf(bug.game), bug.bestOf !== undefined && bestOfWords(bug.bestOf)].filter(Boolean).join(DOT)}</span> {bug.clock && <b>{bug.clock}</b>}
        </p>
        {bug.played.length > 0 && (
          <p className="live__game live__game--over">
            {bug.played.map((game) => (
              <Played key={game.game} game={game} />
            ))}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Your week (What binds 3): the total on the region's backdrop, `Not final` under it until it is final, Average at
 * its left and Highest at its right, a dash before anyone scores. The whole Highest cell opens that manager's team
 * for the week, the number alone where they have no page. `named` says which week it is, where the stage is another's.
 */
function WeekFigures({ week, named }: { week: WeekTotal; named: boolean }) {
  const { highest } = week;
  return (
    <div className="live__total">
      <Backdrop className="live__backdrop" />
      <WeekStatus className="live__status" average={week.average ?? NONE} highest={highest === null ? NONE : pointsOf(highest.points)} {...(highest?.by && { go: managerWeekGo(highest.by, week.week) })}>
        <span className="live__label caps-label">{named ? yourWeekNamed(week.week) : WORDS.yourWeek}</span> <b className={cx("num", week.total >= THREE_FIGURES && "live__sum--wide")}>{pointsOf(week.total)}</b> <FinalChip final={!week.notFinal} />
      </WeekStatus>
    </div>
  );
}

/**
 * Live's head (What binds 2 and 3). Left: the page's name with the competition and week beside it, and under them the
 * series being played. Right, over the panel's column: your week, none before your first deadline, `named` where the
 * stage is another week's.
 */
export function LiveHead({ stage, bug, week, named = false }: { stage: string; bug?: LiveBug; week?: WeekTotal; named?: boolean }) {
  return (
    <header className="live__head">
      <div className="live__title">
        <div className="live__name">
          <h1>{SCREEN_NAME.live}</h1>
          <span className="live__week">{stage}</span>
        </div>
        {bug && <BugNow bug={bug} />}
      </div>
      {week && <WeekFigures week={week} named={named} />}
    </header>
  );
}
