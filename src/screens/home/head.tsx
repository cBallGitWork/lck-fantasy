import { REGION_KEY } from "../../../shared/region";
import { Backdrop, BuffIcon, countdownFigures, countdownText, cx, FigureRow, MainAction, OutlinedKey, OverallLine, RegionBadge, Time, WarningBar, weekLine, weekName } from "../../parts";
import { PATHS } from "../../paths";
import { dateAndTime } from "./lineup";
import type { HomeData, HomeDeadline } from "./types";
import { deadlineTitle, WORDS } from "./words";

/** What the deadline's keys do; the route wires them. */
export interface DeadlineKeys {
  onPickTeam?: () => void;
  onTransfers?: () => void;
}

/** A team's name steps down a size once it is longer than these, so it is never cut (What binds 1). */
const LONG_NAME = 18;
const LONGER_NAME = 26;

/** Pick Team, the page's one filled key, and Transfers: in the head on a desk, in the foot bar on a phone (What binds 6 and 17). */
export function TeamKeys({ onPickTeam, onTransfers }: DeadlineKeys) {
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
 * split is named with it, `Split 2 Week 1` (Craig, 9 Dec 2026). `strip` is the phone's, three cells after the bench.
 */
export function NextDeadlines({ next, strip = false }: { next: HomeDeadline["next"]; strip?: boolean }) {
  return (
    <div className={cx("home__next", strip ? "home__next--strip" : "home__next--rows")}>
      <h2 className="home__label home__next-head">{WORDS.nextDeadlines}</h2>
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
      <div className="home__count-box">
        <Backdrop className="home__backdrop" />
        <p className={cx("home__count num", countdownFigures(deadline.countdown).length > 2 && "home__count--long")}>
          <span className="unseen">{countdownText(deadline.countdown)}</span>
          {countdownFigures(deadline.countdown).map(({ n, unit }) => (
            <span key={unit} aria-hidden="true">
              {n}
              <small>{unit}</small>
            </span>
          ))}
        </p>
      </div>
      <div className="home__keys">
        <TeamKeys {...keys} />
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
 * deadlines. Right: the deadline, gone once the season's last has passed.
 */
export function HomeHead({ data, ...keys }: { data: HomeData } & DeadlineKeys) {
  const { deadline, team } = data;
  return (
    <header className={cx("home__head", deadline === null && "home__head--alone")}>
      <div className="home__team">
        <h1 className={cx("home__name", team.length > LONGER_NAME ? "home__name--longer" : team.length > LONG_NAME && "home__name--long")}>
          <RegionBadge region={REGION_KEY} className="home__badge" />
          <span>{team}</span>
        </h1>
        <OverallLine standing={data.overall} split={data.overallSplit} className="home__overall" />
        {deadline && <NextDeadlines next={deadline.next} />}
      </div>
      {deadline && <DeadlineSide deadline={deadline} {...keys} />}
    </header>
  );
}
