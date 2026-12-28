import { Fragment } from "react";
import { AutoSubMark, Cake, CaptainMark, captainHint, Crest, cx, DOT, flexAs, GoLink, Hint, lineupTitle, Loading, NONE, PlayerName, pointsOf, SectionHead, ShirtTile, TeamBar, VERSUS, weekName } from "../../parts";
import { cardGo } from "../../paths";
import { EmptySquad, isBench, ROLE_NAME, RoleIcon, SQUAD_SIZE, type SlotKey } from "../../rift";
import { buffEffect, captainTimes } from "./buffs";
import type { PickSeries, PointsWeek, ProfilePick } from "./fixtures";
import { benchRole, captainSum, ROW_ARROW, weekTeam, WORDS } from "./words";

/** A role's icon as the lineup draws it: all in the text colour, unread, since the role's word stands beside it. */
const iconOf = (role: SlotKey) => (
  <span className="profile__icon">
    <RoleIcon role={role} solid unread />
  </span>
);

/** The arrow that ends a row that opens, on a phone. */
const TO = (
  <span className="profile__to" aria-hidden="true">
    {ROW_ARROW}
  </span>
);

/** After the role's name, on an auto-sub and on the starter he replaced, as on Points (approved/points/, What binds 29). */
const subMark = ({ autoSub }: ProfilePick) =>
  autoSub && (
    <>
      {" "}
      <AutoSubMark className="profile__sub-mark" />
    </>
  );

/** The dot between two series on one line: a bench player's, and a starter's where his slot is a row. */
const BETWEEN = <span className="profile__opp-dot">{DOT}</span>;

/** A starter's series, a line each, read from his side: the day, `v`, the other side's crest and code, how it ended. */
function SlotSeries({ series }: { series: readonly PickSeries[] }) {
  if (series.length === 0) return <span className="profile__opp profile__opp--none">{WORDS.didntPlay}</span>;
  return (
    <span className="profile__opp">
      {series.map((s, i) => (
        <Fragment key={`${s.day} ${s.opponent}`}>
          {i > 0 && BETWEEN}
          <span className="profile__opp-line">
            <span className="profile__opp-day">{s.day}</span> <span className="profile__opp-v">{VERSUS}</span>{" "}
            <span className="profile__opp-crest">
              <Crest team={s.opponent} size="crestCell" />
            </span>
            <b>{s.opponent}</b> {s.result && <span className="profile__opp-result num">{s.result}</span>}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

/**
 * A starter's slot, Points' (What binds 6 and 7): the role's icon and name; the shirt on a tile of his team's colour,
 * the Captain's C on its corner; his team's bar, his code over his name; the week's points in the display face,
 * a Captain's sum once beside them; then a line a series. On a phone it is a row (What binds 17). It opens his card.
 */
function Slot({ pick, times }: { pick: ProfilePick; times: number }) {
  const { slot } = pick;
  if (isBench(slot)) return null;
  return (
    <GoLink className="profile__slot" go={cardGo(pick.id, pick.slot === "coach")}>
      <span className="profile__role">
        {iconOf(slot)}
        <span className="profile__role-name">
          {pick.plays ? flexAs(ROLE_NAME[slot], ROLE_NAME[pick.plays]) : ROLE_NAME[slot]}
          {subMark(pick)}
        </span>
      </span>
      <ShirtTile team={pick.team} size="slot" played className="profile__tile">
        {pick.mark && (
          <Hint onKey line={captainHint(pick.by ?? times)} className="profile__c-at">
            <CaptainMark size="tile" className="profile__c" />
          </Hint>
        )}
      </ShirtTile>
      <span className="profile__who-line">
        <TeamBar team={pick.team} wide className="profile__bar" />
        <span className="profile__code">{pick.team}</span>{" "}
        <span className="profile__pname">
          {pick.name}
          <Cake id={pick.id} name={pick.name} />
        </span>
      </span>
      {pick.points === undefined ? (
        <b className="profile__pts profile__pts--none" role="img" aria-label={WORDS.noPoints}>
          {NONE}
        </b>
      ) : (
        <b className="profile__pts num">{pointsOf(pick.points)}</b>
      )}
      {pick.own !== undefined && <span className="profile__sum num">{captainSum(pick.own, pick.by ?? times)}</span>}
      <SlotSeries series={pick.series} />
      {TO}
    </GoLink>
  );
}

/**
 * A bench player (What binds 8 and 18): his number, role, shirt, team and name, his series on one line under his name
 * and his points at the end, quiet because they don't count. With no games: `Didn't play`, and a dash for the figure.
 * His role is the one his pick carries, never guessed: a bench pick with none is an error.
 */
function BenchPick({ pick, order }: { pick: ProfilePick; order: number }) {
  const role = pick.plays;
  if (role === undefined) throw new Error(`${pick.name} is on the bench with no role`);
  return (
    <GoLink className="profile__sub" go={cardGo(pick.id, role === "coach")}>
      <b className="profile__sub-order">
        {order}
      </b>
      <span className="profile__role">
        {iconOf(role)}
        <span className="profile__role-name">
          <span className="profile__sub-place">{benchRole(order, ROLE_NAME[role])}</span>
          <span className="profile__sub-role">{ROLE_NAME[role]}</span>
          {subMark(pick)}
        </span>
      </span>
      <ShirtTile team={pick.team} size="row" played className="profile__tile" />
      <span className="profile__sub-who">
        <PlayerName team={pick.team} id={pick.id} name={pick.name} row className="profile__who-line" />
        <span className="profile__opp profile__opp--run">
          {pick.series.length === 0
            ? WORDS.didntPlay
            : pick.series.map((s, i) => (
                <Fragment key={`${s.day} ${s.opponent}`}>
                  {i > 0 && BETWEEN}
                  <span className="profile__opp-line">
                    {s.day} {VERSUS} <b>{s.opponent}</b> {s.result && <b className="num">{s.result}</b>}
                  </span>
                </Fragment>
              ))}
        </span>
      </span>
      {pick.points === undefined ? (
        <span className="profile__pts profile__pts--none" role="img" aria-label={WORDS.noPoints}>
          {NONE}
        </span>
      ) : (
        <span className="profile__pts num">{pointsOf(pick.points)}</span>
      )}
      {TO}
    </GoLink>
  );
}

/**
 * Points (What binds 6 to 8, 17 and 18): the week's seven starters on a band, in role order,
 * then the bench in its order. A week whose team hasn't been read yet shows it loading.
 */
export function ProfilePoints({ week }: { week: PointsWeek }) {
  if (!week.team) return <Loading rows={SQUAD_SIZE} label={weekTeam(week.week)} />;
  // No team saved for the split scored zero (spec/03): the slots stand empty, as on Points.
  if (week.team.length === 0) return <EmptySquad title={lineupTitle(week.week)} />;
  const starters = week.team.filter((pick) => !isBench(pick.slot));
  const bench = week.team.filter((pick) => isBench(pick.slot));
  const times = captainTimes(week.buff);
  return (
    <section className="profile__points" aria-label={weekName(week.week)}>
      <SectionHead band>{lineupTitle(week.week)}</SectionHead>
      <div className="profile__slots">
        {starters.map((pick) => (
          <div key={pick.slot} className="profile__cell">
            <Slot pick={pick} times={times} />
          </div>
        ))}
      </div>
      {bench.length > 0 && (
        <div className={cx("profile__bench", buffEffect(week.buff) === "benchBoost" && "profile__bench--counts")}>
          <h3 className="profile__bench-head">{WORDS.bench}</h3>
          {bench.map((pick, i) => (
            <BenchPick key={pick.slot} pick={pick} order={i + 1} />
          ))}
        </div>
      )}
    </section>
  );
}
