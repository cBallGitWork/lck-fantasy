import { REGION_KEY } from "../../../shared/region";
import { ArrowLink, Backdrop, BREAK_WORDS, BuffIcon, count, CountdownFigures, countdownText, cx, FigureRow, FinalTag, GoLink, GoWord, HEADS, MainAction, NONE, OutlinedKey, OverallLine, Panel, pointsOf, RegionBadge, splitOver, Tag, Time, WarningBar, weekBeside, weekLine, weekName } from "../../parts";
import { managerWeekGo, PATHS } from "../../paths";
import { dateAndTime } from "./lineup";
import type { HomeBreakData, HomeData, HomeDeadline, HomeWeek } from "./types";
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
 * The next three deadlines (What binds 7 and 19): the week, then its day and time; one in the next
 * split is named with it, `Split 2 Week 1` (Craig, 9 Dec 2026). On a desk a block on a band under All managers;
 * `strip` is the phone's, three cells after the bench; `rows` stand in the head between the splits, the title naming the split.
 */
export function NextDeadlines({ next, title = WORDS.nextDeadlines, as = "block" }: { next: HomeDeadline["next"]; title?: string; as?: "block" | "strip" | "rows" }) {
  const rows = next.map((n) => {
    const { date, time } = dateAndTime(n.local);
    return (
      <div key={`${n.split ?? ""}${n.week}`} className="home__next-row">
        <b>{n.split === undefined ? weekName(n.week) : weekLine(n.split, n.week)}</b>
        <span className="home__next-when">
          <span>{date}</span> <b>{time}</b>
        </span>
      </div>
    );
  });
  if (as === "block")
    return (
      <Panel band title={title} className="home__block home__next--block">
        {rows}
      </Panel>
    );
  return (
    <div className={`home__next--${as}`}>
      <h2 className="home__next-head caps-label">{title}</h2>
      {rows}
    </div>
  );
}

/**
 * The last week in the head (What binds 7): its name, the total as the large figure with its tags (the buff on, then
 * `Final` or `Not final`), Average and Highest, a dash before anyone scores, Highest the link to its manager's week, and Points ›. On a phone it stands just
 * above the lineup, Average and Highest on a line of their own. `now` is the week Home is about.
 */
export function LastWeek({ week, now }: { week: HomeWeek; now: number }) {
  return (
    <section className="home__last">
      <div className="home__last-total">
        <h2 className="caps-label">{weekBeside(week.week, now)}</h2> <b className="home__last-points display-face num">{pointsOf(week.points)}</b>
        <span className="home__last-tags">
          {week.buff && <Tag chip>{week.buff}</Tag>}
          <FinalTag final={week.final} chip />
        </span>
      </div>
      <div className="home__last-sides">
        <p className="home__last-side">
          {HEADS.average} <b className="num">{week.average ?? NONE}</b>
        </p>
        {week.highestBy ? (
          <GoLink go={managerWeekGo(week.highestBy, week.week)} className="home__last-side hit-target">
            <GoWord>{HEADS.highest}</GoWord> <b className="num">{week.highest ?? NONE}</b>
          </GoLink>
        ) : (
          <p className="home__last-side">
            {HEADS.highest} <b className="num">{week.highest ?? NONE}</b>
          </p>
        )}
      </div>
      <ArrowLink go={{ to: PATHS.points }}>{WORDS.points}</ArrowLink>
    </section>
  );
}

/** The countdown, the page's biggest figure, on the region's backdrop. */
function CountdownBox({ words }: { words: string }) {
  return (
    <div className="home__count-box">
      <Backdrop className="home__backdrop" />
      <CountdownFigures words={words} part="display-face" className="home__count" />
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
            <span className="caps-label">{BREAK_WORDS.transfersOpen}</span>{" "}
            <b>
              <Time local={next.opens} sans />
            </b>
          </p>
          <CountdownBox words={next.countdown} />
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
        <span className="caps-label">{deadlineTitle(deadline.week)}</span>{" "}
        <b>
          <Time local={deadline.local} sans />
        </b>
      </p>
      <CountdownBox words={countdownText(deadline.countdown)} />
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
            <WarningBar key={d.name} team={d.team} id={d.id} name={d.name} news={{ flag: d.flag, note: d.note }} go={{ to: PATHS.pickTeam }} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Home's head (What binds 1 and 6). Left: the region's badge and the team's name, Overall as one line, the last
 * week. Right: the deadline, gone once the season's last has passed; between the splits, when transfers open, with the next deadlines at the left.
 */
export function HomeHead({ data, ...keys }: { data: HomeData } & DeadlineKeys) {
  const { deadline, team } = data;
  return (
    <header className={cx("home__head", data.state === "break" && data.next === null && "home__head--over", deadline === null && data.state !== "break" && "home__head--alone")}>
      <div className="home__team">
        <h1 className={cx("home__name display-face", team.length > LONGER_NAME ? "home__name--longer" : team.length > LONG_NAME && "home__name--long")}>
          <RegionBadge region={REGION_KEY} className="home__badge" />
          <span>{team}</span>
        </h1>
        <OverallLine standing={data.overall} split={data.overallSplit} className="home__overall" />
        {data.state !== "break" && data.week && <LastWeek week={data.week} now={data.series.week} />}
        {data.state === "break" && data.next && <NextDeadlines next={data.next.deadlines} title={splitDeadlines(data.next.split)} as="rows" />}
      </div>
      {deadline && <DeadlineSide deadline={deadline} {...keys} />}
      {data.state === "break" && <BreakSide {...data} />}
    </header>
  );
}
