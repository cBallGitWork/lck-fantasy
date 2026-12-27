import { REGION_KEY } from "../../../shared/region";
import { Backdrop, BREAK_WORDS, BuffIcon, count, countdownFiguresIn, countdownText, cx, FigureRow, MainAction, NONE, OutlinedKey, OverallLine, RegionBadge, splitOver, Time, WarningBar, weekLine, weekName } from "../../parts";
import { PATHS } from "../../paths";
import { dateAndTime } from "./lineup";
import type { HomeBreakData, HomeData, HomeDeadline } from "./types";
import { deadlineTitle, splitDeadlines, WORDS } from "./words";

/** What the deadline's keys do; the route wires them. */
export interface DeadlineKeys {
  onPickSquad?: () => void;
  onPickTeam?: () => void;
  onTransfers?: () => void;
}

/** A team's name steps down a size once it is longer than these, so it is never cut (What binds 1). */
const LONG_NAME = 18;
const LONGER_NAME = 26;

/** Pick Team, the page's one filled key, and Transfers: in the head on a desk, in the foot bar on a phone (What binds 6 and 17).
 *  With no team saved for the split, Pick your squad alone (spec/12, Home). */
export function TeamKeys({ needsTeam, onPickSquad, onPickTeam, onTransfers }: DeadlineKeys & Pick<HomeDeadline, "needsTeam">) {
  if (needsTeam)
    return (
      <MainAction wide tall onClick={onPickSquad}>
        {WORDS.pickSquad}
      </MainAction>
    );
  return (
    <>
      <MainAction wide tall onClick={onPickTeam}>
        {WORDS.pickTeam}
      </MainAction>
      <OutlinedKey onClick={onTransfers}>{WORDS.transfers}</OutlinedKey>
    </>
  );
}

/**
 * The next three deadlines (What binds 1 and 19): the week, then its date and time with no day; one in the next
 * split is named with it, `Split 2 Week 1` (Craig, 9 Dec 2026). Between the splits the title names the split. `strip` is the phone's, three cells after the bench.
 */
export function NextDeadlines({ next, title = WORDS.nextDeadlines, strip = false }: { next: HomeDeadline["next"]; title?: string; strip?: boolean }) {
  return (
    <div className={cx("home__next", strip ? "home__next--strip" : "home__next--rows")}>
      <h2 className="home__label home__next-head">{title}</h2>
      {next.map((n) => {
        const { date, time } = dateAndTime(n.local);
        return (
          <div key={`${n.split ?? ""}${n.week}`} className="home__next-row">
            <b>{n.split === undefined ? weekName(n.week) : weekLine(n.split, n.week)}</b>
            <span className="home__next-when">
              <span>{date}</span> <b>{time}</b>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** The countdown, the page's biggest figure, on the region's backdrop. */
function CountdownFigures({ words }: { words: string }) {
  const figures = countdownFiguresIn(words);
  return (
    <div className="home__count-box">
      <Backdrop className="home__backdrop" />
      <p className={cx("home__count num", figures.length > 2 && "home__count--long")}>
        <span className="unseen">{words}</span>
        {figures.map(({ n, unit }) => (
          <span key={unit} aria-hidden="true">
            {n}
            <small>{unit}</small>
          </span>
        ))}
      </p>
    </div>
  );
}

/**
 * The head's right side between the splits (approved/between-splits/, Home 1): `Split 1 is over`, when transfers open
 * and the countdown to it, or with no dates yet `Split 1 is over` alone on the backdrop; then the season's points.
 */
function BreakSide({ over, next, seasonPoints }: HomeBreakData) {
  return (
    <div className="home__deadline home__deadline--break">
      {next ? (
        <>
          <p className="home__over">{splitOver(over)}</p>
          <p className="home__due">
            <span className="home__label">{BREAK_WORDS.transfersOpen}</span>{" "}
            <b>
              <Time local={next.opens} sans />
            </b>
          </p>
          <CountdownFigures words={next.countdown} />
        </>
      ) : (
        <div className="home__count-box home__count-box--over">
          <Backdrop className="home__backdrop" />
          <p className="home__over">{splitOver(over)}</p>
        </div>
      )}
      <div className="home__figures home__season">
        <FigureRow label={BREAK_WORDS.seasonPoints} figure={<span className="num">{seasonPoints === null ? NONE : count(seasonPoints)}</span>} />
      </div>
    </div>
  );
}

/**
 * The head's right side (What binds 6): `Week N deadline` and its day and time; the countdown, the page's biggest
 * figure, on the region's backdrop; Pick Team and Transfers; free transfers; the played buff; a warning bar for each
 * starter who may not play, opening Pick Team.
 */
function DeadlineSide({ deadline, ...keys }: { deadline: HomeDeadline } & DeadlineKeys) {
  return (
    <div className="home__deadline">
      <p className="home__due">
        <span className="home__label">{deadlineTitle(deadline.week)}</span>{" "}
        <b>
          <Time local={deadline.local} sans />
        </b>
      </p>
      <CountdownFigures words={countdownText(deadline.countdown)} />
      <div className={cx("home__keys", deadline.needsTeam && "home__keys--one")}>
        <TeamKeys needsTeam={deadline.needsTeam} {...keys} />
      </div>
      <div className="home__figures">
        <FigureRow label={WORDS.freeTransfers} figure={<span className="num">{deadline.freeTransfers ?? WORDS.unlimited}</span>} />
        {deadline.buff && (
          <FigureRow
            label={WORDS.buff}
            figure={
              <span className="home__buff">
                <BuffIcon effect={deadline.buff.effect} className="home__buff-icon" />
                {deadline.buff.name}
              </span>
            }
          />
        )}
      </div>
      {deadline.doubts.length > 0 && (
        <div className="home__warnings">
          {deadline.doubts.map((d) => (
            <WarningBar key={d.name} team={d.team} name={d.name} news={{ flag: d.flag, note: d.note }} go={{ to: PATHS.pickTeam }} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Home's head (What binds 1 and 6). Left: the region's badge and the team's name, Overall as one line, the next
 * deadlines. Right: the deadline, gone once the season's last has passed; between the splits, when transfers open.
 */
export function HomeHead({ data, ...keys }: { data: HomeData } & DeadlineKeys) {
  const { deadline, teamName } = data;
  return (
    <header className={cx("home__head", data.state === "break" && data.next === null && "home__head--over", deadline === null && data.state !== "break" && "home__head--alone")}>
      <div className="home__team">
        <h1 className={cx("home__name", teamName.length > LONGER_NAME ? "home__name--longer" : teamName.length > LONG_NAME && "home__name--long")}>
          <RegionBadge region={REGION_KEY} className="home__badge" />
          <span>{teamName}</span>
        </h1>
        <OverallLine standing={data.overall} split={data.overallSplit} className="home__overall" />
        {deadline && <NextDeadlines next={deadline.next} />}
        {data.state === "break" && data.next && <NextDeadlines next={data.next.deadlines} title={splitDeadlines(data.next.split)} />}
      </div>
      {deadline && <DeadlineSide deadline={deadline} {...keys} />}
      {data.state === "break" && <BreakSide {...data} />}
    </header>
  );
}
