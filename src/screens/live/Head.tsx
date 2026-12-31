import type { ReactNode } from "react";
import { Backdrop, bestOfWords, Crest, cx, DOT, GoLink, NONE, pointsOf, score as scoreText, TAG_WORD } from "../../parts";
import { managerWeekGo, SCREEN_NAME } from "../../paths";
import type { FinalBug, LiveBug, WeekTotal } from "./types";
import { gameOf, WORDS } from "./words";

/** The live mark (plate.md, Rules 19): a dark chip, a dot and `Live`; `small` on the live game in a player's row. */
export function LiveMark({ small = false }: { small?: boolean }) {
  return <span className={cx("live__mark", small && "live__mark--small")}>{WORDS.live}</span>;
}

/** `Final` or `Not final`, one filled chip, set by the figure it speaks for (plate.md, Rules 14). */
function FinalChip({ final }: { final: boolean }) {
  return <span className="live__final">{final ? TAG_WORD.final : TAG_WORD.notFinal}</span>;
}

/** The scorebug (What binds 2), mirrored about the series score: code, crest, the score on a lit block, crest, code. */
function Scorebug({ home, away, score }: { home: string; away: string; score: readonly [number, number] }) {
  return (
    <div className="live__bug">
      <b className="live__code">{home}</b>
      <Crest team={home} size="liveCrest" />
      <b className="live__score num">{scoreText(score)}</b>
      <Crest team={away} size="liveCrest" />
      <b className="live__code">{away}</b>
    </div>
  );
}

const lengthOf = (bestOf?: number) => (bestOf === undefined ? [] : [bestOfWords(bestOf)]);

/** The series being played, in the head: the scorebug, then the live mark, the game and the length. */
export function BugNow({ bug }: { bug: LiveBug }) {
  return (
    <>
      <Scorebug {...bug} />
      <p className="live__meta">
        <LiveMark />
        <span className="live__label caps-label num">{[gameOf(bug.game), ...lengthOf(bug.bestOf)].join(DOT)}</span>
      </p>
    </>
  );
}

/** With nothing live, the week's last series: its score, `Final` once its points no longer move, its day and its length. */
export function BugFinal({ bug }: { bug: FinalBug }) {
  return (
    <>
      <Scorebug {...bug} />
      <p className="live__meta">
        <FinalChip final={bug.final} />
        <span className="live__label caps-label num">{[WORDS.lastSeries, bug.day, ...lengthOf(bug.bestOf)].join(DOT)}</span>
      </p>
    </>
  );
}

/**
 * Your week (What binds 3): the total on the region's backdrop, `Not final` under it until it is final, Average at
 * its left and Highest at its right, a dash before anyone scores. The whole Highest cell opens that manager's team
 * for the week, the number alone where they have no page.
 */
function WeekFigures({ week }: { week: WeekTotal }) {
  const { highest } = week;
  const top = <b className="num">{highest === null ? NONE : pointsOf(highest.points)}</b>;
  return (
    <div className="live__total">
      <Backdrop className="live__backdrop" />
      <div className="live__status">
        <p className="live__side">
          <span>{WORDS.average}</span> <b className="num">{week.average ?? NONE}</b>
        </p>
        <p className="live__sum">
          <span className="live__label caps-label">{WORDS.yourWeek}</span> <b className="num">{pointsOf(week.total)}</b> <FinalChip final={!week.notFinal} />
        </p>
        {highest === null || highest.by === null ? (
          <p className="live__side">
            <span>{WORDS.highest}</span> {top}
          </p>
        ) : (
          <GoLink className="live__side" go={managerWeekGo(highest.by, week.week)}>
            <span className="arrow-link live__go">{WORDS.highest} ›</span> {top}
          </GoLink>
        )}
      </div>
    </div>
  );
}

/**
 * Live's head (What binds 2 and 3). Left: the page's name with the competition and week beside it, and under them the
 * series, named here and nowhere else. Right, over the panel's column: your week, none before your first deadline.
 */
export function LiveHead({ stage, bug, week }: { stage?: string; bug?: ReactNode; week?: WeekTotal }) {
  return (
    <header className="live__head">
      <div className="live__title">
        <div className="live__name">
          <h1>{SCREEN_NAME.live}</h1>
          {stage && <span className="live__week">{stage}</span>}
        </div>
        {bug && <div className="live__series">{bug}</div>}
      </div>
      {week && <WeekFigures week={week} />}
    </header>
  );
}
