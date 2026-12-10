import {
  BuffIcon,
  count,
  FinalTag,
  GoLink,
  LinkGo,
  MainAction,
  NONE,
  OutlinedKey,
  Panel,
  pct,
  RankMove,
  Table,
  Tag,
  Time,
  weekName,
} from "../../parts";
import { managerWeekGo, PATHS } from "../../paths";
import { NewsFlag, ROLE_NAME } from "../../rift";
import type { HomeDeadline, HomeLeague, HomeWeek } from "./types";
import "./side.css";
import { FactLabel, Who } from "./who";
import { COUNTDOWN_UNIT, deadlineTitle, WORDS } from "./words";

/** What the Deadline panel's keys do; the route wires them. */
export interface DeadlineKeys {
  onPickTeam?: () => void;
  onTransfers?: () => void;
}

/** The countdown, Home's one key figure: its numbers large, its units small and grey; days only while there are any. */
function CountdownFigure({
  countdown,
}: {
  countdown: HomeDeadline["countdown"];
}) {
  const units = (["days", "hours", "minutes"] as const).filter(
    (unit, i) => i > 0 || countdown[unit] > 0,
  );
  return (
    <p className="home__count num">
      {units.map((unit) => (
        <span key={unit}>
          {countdown[unit]}
          <small>{COUNTDOWN_UNIT[unit]}</small>
        </span>
      ))}
    </p>
  );
}

/**
 * The side column's first panel (approved/home/, What binds 6): the countdown and the time under it,
 * Pick Team (the page's one filled key) and Transfers, free transfers, the played buff, a row for each
 * starter who may not play (opening Pick Team), then the next three deadlines.
 */
export function DeadlinePanel({
  deadline,
  onPickTeam,
  onTransfers,
}: { deadline: HomeDeadline } & DeadlineKeys) {
  return (
    <Panel title={deadlineTitle(deadline.week)} band className="home__panel">
      <CountdownFigure countdown={deadline.countdown} />
      <p className="home__when home__mid">
        <Time local={deadline.local} sans />
      </p>
      <div className="home__keys">
        <MainAction wide onClick={onPickTeam}>
          {WORDS.pickTeam}
        </MainAction>
        <OutlinedKey onClick={onTransfers}>{WORDS.transfers}</OutlinedKey>
      </div>
      <dl className="home__figs">
        <div>
          <dt>{WORDS.freeTransfers}</dt>
          <dd className="num">{deadline.freeTransfers}</dd>
        </div>
        {deadline.buff && (
          <div>
            <dt>{WORDS.buff}</dt>
            <dd className="home__buff">
              <BuffIcon
                effect={deadline.buff.effect}
                className="home__buff-icon"
              />
              {deadline.buff.name}
            </dd>
          </div>
        )}
      </dl>
      {deadline.doubts.map((d) => (
        <GoLink
          key={d.name}
          go={{ to: PATHS.pickTeam }}
          className="home__doubt hover-line"
        >
          <NewsFlag flag={d.flag} className="home__flag" />
          <Who who={d} />
          <span className="home__mid">{ROLE_NAME[d.role]}</span>
          <span className="home__doubt-end">
            <Tag>{d.flag}</Tag>
            <span className="home__mid">{d.note}</span>›
          </span>
        </GoLink>
      ))}
      <dl className="home__figs">
        <div className="home__sub">
          <dt>{WORDS.next}</dt>
        </div>
        {deadline.next.map((n) => (
          <div key={n.week}>
            <dt>{weekName(n.week)}</dt>
            <dd className="home__plain">
              <Time local={n.local} sans />
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

/**
 * The week's panel (What binds 7): titled with its week, Points › in its band; the total with its
 * tags (the buff on, then `Final` or `Not final`); Average, a dash before anyone scores; Highest ›, opening
 * that manager's team for the week; then the last finished week's star and flop, each with points and
 * effective ownership, under a band naming that week, none until Week 1 is final (Craig, 8 and 9 Dec 2026).
 */
export function WeekPanel({ week }: { week: HomeWeek }) {
  const { starFlop } = week;
  return (
    <Panel
      title={weekName(week.week)}
      band
      go={<LinkGo go={{ to: PATHS.points }}>{WORDS.points}</LinkGo>}
      className="home__panel"
    >
      <p className="home__total">
        <b className="num">{week.points}</b>
        {week.buff && <Tag>{week.buff}</Tag>}
        <FinalTag final={week.final} />
      </p>
      <dl className="home__figs">
        <div>
          <dt>{WORDS.average}</dt>
          <dd className="num">{week.average ?? NONE}</dd>
        </div>
        <div>
          <dt>{WORDS.highest}</dt>
          <dd>
            <LinkGo go={managerWeekGo(week.highestBy, week.week)}>
              <span className="num">{week.highest}</span>
            </LinkGo>
          </dd>
        </div>
      </dl>
      {starFlop && <StarFlop starFlop={starFlop} />}
    </Panel>
  );
}

/** The last finished week's star and flop, under a band naming that week. */
function StarFlop({
  starFlop,
}: {
  starFlop: NonNullable<HomeWeek["starFlop"]>;
}) {
  return (
    <Table
      own="panel__rows home__rows"
      headRowClass="home__sub"
      rows={[
        ...starFlop.stars.map((pick) => ({ kind: "star" as const, pick })),
        ...starFlop.flops.map((pick) => ({ kind: "flop" as const, pick })),
      ]}
      rowKey={(r) => `${r.kind}-${r.pick.name}`}
      columns={[
        // Star and Flop open that week's Perfect game (Craig, 30 Nov 2026).
        {
          key: "kind",
          head: weekName(starFlop.week),
          headSpan: 2,
          cell: (r) => (
            <GoLink
              go={{
                to: PATHS.perfectGameWeek,
                params: { week: String(starFlop.week) },
              }}
              className="hover-line hit-target"
            >
              <FactLabel kind={r.kind} />
            </GoLink>
          ),
        },
        { key: "who", cell: (r) => <Who who={r.pick} /> },
        {
          key: "points",
          head: WORDS.pts,
          headClass: "num",
          figure: true,
          cell: (r) => <b>{r.pick.points}</b>,
        },
        {
          key: "owned",
          head: WORDS.owned,
          headClass: "num",
          figure: true,
          className: "home__owned quiet",
          cell: (r) => pct(r.pick.eoPct),
        },
      ]}
    />
  );
}

/** Each league's rank and move (What binds 8); Overall is left out, since the head shows it. */
export function Leagues({ leagues }: { leagues: HomeLeague[] }) {
  return (
    <Panel
      title={WORDS.leagues}
      band
      go={<LinkGo go={{ to: PATHS.leagues }}>{WORDS.allLeagues}</LinkGo>}
      className="home__panel"
    >
      <Table
        own="panel__rows home__rows"
        rows={leagues}
        rowKey={(l) => l.id}
        columns={[
          { key: "name", cell: (l) => l.name },
          // Plain numbers in every league, private ones too (spec/12-pages.md:140).
          { key: "rank", figure: true, cell: (l) => <b>{count(l.rank)}</b> },
          {
            key: "move",
            figure: true,
            className: "home__move",
            cell: (l) => <RankMove move={l.move} />,
          },
        ]}
      />
    </Panel>
  );
}
