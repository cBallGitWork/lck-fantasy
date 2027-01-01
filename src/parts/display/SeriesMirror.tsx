import type { ReactNode } from "react";
import { seriesGo } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { Strip } from "../frame/Strip";
import { cx } from "../util/cx";
import { CAPTAIN_MARK, seriesSaid, starterSaid } from "../words";
import { CaptainMark } from "./CaptainMark";
import { Crest } from "./Crest";
import "./SeriesMirror.css";
import { WarningTriangle } from "./WarningTriangle";

/** A team's code longer than this, as `SHFT` or `MKOI`, is a step smaller in a day's narrow column. */
const SHORT_CODE = 3;

/** One of your starters who plays in a series. */
export interface MirrorStarter {
  team: string;
  name: string;
  /** His role in words, for a screen reader: `Mid`. */
  role: string;
  /** His role's icon: the Rift's, which a part can't import. */
  icon: ReactNode;
  captain?: boolean;
  /** His news flag, where it holds for this series: `Not starting`. */
  news?: string;
}

/** One series as the mirrored list shows it. */
export interface MirrorSeries {
  id: string;
  /** `Sat 16 Jan`. */
  day: string;
  /** Its time in the manager's own zone: `8:00am`. */
  local: string;
  home: string;
  away: string;
  /** Once it has a score, what stands where its time did: `2–1`. */
  result?: ReactNode;
  /** The side that lost, once it is over: its code is quiet (approved/points/, What binds 9). */
  lost?: "home" | "away";
  /** Your starters on either side; never the bench. */
  starters?: readonly MirrorStarter[];
  /** What stands at the row's right where its day stands at its left (`dated`): `Final`. */
  note?: ReactNode;
}

/** The Captain and a starter with news carry a mark beside the icon. */
const marked = (starter: MirrorStarter) => starter.captain === true || starter.news !== undefined;

/**
 * A side's starters, whoever carries a mark standing outermost: first on the home side, which runs in from the left,
 * last on the away side.
 */
function sideOf(series: MirrorSeries, side: "home" | "away"): MirrorStarter[] {
  const theirs = (series.starters ?? []).filter((starter) => starter.team === series[side]);
  const markedFirst = [...theirs.filter(marked), ...theirs.filter((starter) => !marked(starter))];
  return side === "home" ? markedFirst : markedFirst.reverse();
}

function Starters({ starters, side }: { starters: readonly MirrorStarter[]; side: "home" | "away" }) {
  return (
    <span className={`series-mirror__starters series-mirror__starters--${side}`}>
      {starters.map((starter) => {
        const said = starterSaid(starter.team, starter.name, [starter.role, ...(starter.captain ? [CAPTAIN_MARK.name] : []), ...(starter.news ? [starter.news] : [])]);
        return (
          <span key={starter.name} className="series-mirror__starter" role="img" aria-label={said} title={said}>
            <span className="series-mirror__icon">{starter.icon}</span>
            {starter.captain && <CaptainMark size="series" unread />}
            {starter.news && <WarningTriangle />}
          </span>
        );
      })}
    </span>
  );
}

/** The series in the list's order, each day's together. */
function byDay(series: readonly MirrorSeries[]): MirrorSeries[][] {
  const days: MirrorSeries[][] = [];
  for (const one of series) {
    const last = days.at(-1);
    if (last?.[0]?.day === one.day) last.push(one);
    else days.push([one]);
  }
  return days;
}

/**
 * The week's series, by day, each mirrored about its time: code, crest, time, crest, code (approved/home/, What binds
 * 10 and 20; plate.md, Rules 13), each day under a strip that names it. A
 * series that holds one of your starters has its time lit, his role's icon beside his team on the row's outer side,
 * and beside the icon, never on it, the Captain's small C and the warning triangle. On a phone the lit time stands
 * alone. Every row opens its Series page (spec/12, Series page). `columns` is Pick Team's (approved/pick-team/, What
 * binds 8): a column a day across the page, the day over its rows; rows by day again on a narrow window. `results` is
 * that with the week's scores in it (approved/points/, What binds 9). `big` is Schedule's (approved/lck-hub/, What
 * binds 3 and 4), a size up and the whole row its link, with each team's `records` outside its code under their head.
 * `dated` is Live's (approved/live/, What binds 16), that size with no strips: each row's day at its left and its `note` at its right.
 */
export function SeriesMirror({
  series,
  columns = false,
  results = false,
  big = false,
  dated = false,
  records,
}: {
  series: readonly MirrorSeries[];
  columns?: boolean;
  results?: boolean;
  big?: boolean;
  dated?: boolean;
  records?: { head: string; of: (team: string) => ReactNode };
}) {
  const crest = big || dated ? "scheduleCrest" : columns ? "crestCell" : "crestGame";
  return (
    <div className={cx("series-mirror", columns && "series-mirror--columns", results && "series-mirror--results", (big || dated) && "series-mirror--big", dated && "series-mirror--dated")}>
      {records && (
        <div className="series-mirror__heads">
          <span>{records.head}</span>
          <span>{records.head}</span>
        </div>
      )}
      {byDay(series).map((day) => (
        <div key={day[0]?.id} className="series-mirror__day">
          {!dated && (
            <Strip className="series-mirror__day-strip caps-label">
              {day[0]?.day}
            </Strip>
          )}
          {day.map((one) => {
            const home = sideOf(one, "home");
            const away = sideOf(one, "away");
            const yours = home.length + away.length > 0;
            return (
              <div key={one.id} className="series-mirror__row">
                {dated ? <span className="series-mirror__when">{one.day}</span> : <Starters starters={home} side="home" />}
                <GoLink go={seriesGo(one.id)} className="series-mirror__go" label={seriesSaid(one.home, one.away, `${one.day} ${one.local}`)}>
                  {big && <span className="series-mirror__record num">{records?.of(one.home)}</span>}
                  <b className={cx("series-mirror__code series-mirror__code--home", one.home.length > SHORT_CODE && "series-mirror__code--long", one.lost === "home" && "series-mirror__code--lost")}>{one.home}</b>
                  <Crest team={one.home} size={crest} />
                  <span className={cx("series-mirror__time", yours && "series-mirror__time--lit")}>{one.result ?? one.local}</span>
                  <Crest team={one.away} size={crest} />
                  <b className={cx("series-mirror__code", one.away.length > SHORT_CODE && "series-mirror__code--long", one.lost === "away" && "series-mirror__code--lost")}>{one.away}</b>
                  {big && <span className="series-mirror__record series-mirror__record--away num">{records?.of(one.away)}</span>}
                </GoLink>
                {dated ? <span className="series-mirror__when series-mirror__when--note">{one.note}</span> : <Starters starters={away} side="away" />}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
