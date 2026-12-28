import type { ReactNode } from "react";
import { bestOfWords, CAPTAIN_MARK, CaptainMark, Crest, cx, DOT, GoLink, SectionHead, starterSaid, WarningTriangle, WeekStep } from "../../parts";
import { seriesGo } from "../../paths";
import { ROLE_NAME, RoleIcon } from "../../rift";
import type { HubSeries, HubStarter, HubWeek } from "./types";
import { WORDS } from "./words";

/** The week's line: `‹ Week 4 ›`, then at the right its dates and `Best of 3`, said once; an arrow is off where there is no week that way. */
export function WeekTitle({ week, onPrev, onNext }: { week: HubWeek; onPrev?: () => void; onNext?: () => void }) {
  return (
    <SectionHead className="lck-hub__title" noteClass="lck-hub__note" note={[week.dates, week.bestOf && bestOfWords(week.bestOf)].filter(Boolean).join(DOT)}>
      <WeekStep prev={onPrev} next={onNext} className="lck-hub__step" quiet>
        {week.label}
      </WeekStep>
    </SectionHead>
  );
}

type Side = "home" | "away";

/** What a series row shows beside each team and where its time stands. */
export interface SeriesCells {
  /** Each side's record in quieter ink, outside its code: `5–1`. */
  record?: (team: string) => ReactNode;
  /** What stands between the crests: the time, or the score. */
  middle: ReactNode;
  /** Its loser, in plain weight; neither before it is played. */
  loser?: Side;
  /** It is over: the row is marked a result's. */
  result?: boolean;
}

/** The Captain and a starter with news on this series' day carry a mark beside the icon. */
const newsOn = (starter: HubStarter, series: HubSeries) => (starter.news?.day === series.day ? starter.news.flag : undefined);
const marked = (starter: HubStarter, series: HubSeries) => starter.captain === true || newsOn(starter, series) !== undefined;

/** A side's starters, whoever carries a mark outermost: first on the home side, which runs in from the left, last on the away side. */
function sideOf(starters: readonly HubStarter[], series: HubSeries, side: Side): HubStarter[] {
  const theirs = starters.filter((starter) => starter.team === series[side]);
  const markedFirst = [...theirs.filter((starter) => marked(starter, series)), ...theirs.filter((starter) => !marked(starter, series))];
  return side === "home" ? markedFirst : markedFirst.reverse();
}

/** Your starters on one side of a series (What binds 8): each one's role icon nearest his team, the small C and the warning on its outer side. */
function Starters({ starters, series, side }: { starters: readonly HubStarter[]; series: HubSeries; side: Side }) {
  return (
    <span className={`lck-hub__starters lck-hub__starters--${side}`}>
      {starters.map((starter) => {
        const news = newsOn(starter, series);
        const said = starterSaid(starter.team, starter.name, [ROLE_NAME[starter.role], ...(starter.captain ? [CAPTAIN_MARK.name] : []), ...(news ? [news] : [])]);
        return (
          <span key={starter.name} className="lck-hub__starter" role="img" aria-label={said} title={said}>
            <RoleIcon role={starter.role} solid unread className="lck-hub__starter-icon" />
            {starter.captain && <CaptainMark size="series" unread />}
            {news && <WarningTriangle />}
          </span>
        );
      })}
    </span>
  );
}

const code = (team: string, side: Side, loser?: Side) => <b className={cx("lck-hub__code", `lck-hub__code--${side}`, loser === side && "lck-hub__loser")}>{team}</b>;

/**
 * The week's series by day (What binds 3, 8 and 15), each one row mirrored about its time: record, code, crest, time,
 * crest, code, record, then `›`; the whole row opens the Series page. A day heads its series with its day and date. A
 * series that holds one of `starters` has its time lit and his marks on his team's outer side; a phone shows the lit
 * time alone. `heads` names the records once, above the first day.
 */
export function SeriesDays({
  series,
  cells,
  starters = [],
  heads = false,
}: {
  series: readonly HubSeries[];
  cells: (s: HubSeries) => SeriesCells;
  starters?: readonly HubStarter[];
  heads?: boolean;
}) {
  const days: { day: string; date: string; series: HubSeries[] }[] = [];
  for (const s of series) {
    const last = days.at(-1);
    if (last?.date === s.date) last.series.push(s);
    else days.push({ day: s.day, date: s.date, series: [s] });
  }
  return (
    <div className="lck-hub__days">
      {heads && (
        <div className="lck-hub__row lck-hub__heads">
          <span className="lck-hub__heads-home">{WORDS.record}</span>
          <span className="lck-hub__heads-away">{WORDS.record}</span>
        </div>
      )}
      {days.map((d) => (
        <div key={d.date} className="lck-hub__day">
          <h3 className="lck-hub__day-head">
            <span className="lck-hub__day-name">{d.day}</span> <span className="lck-hub__day-date">{d.date}</span>
          </h3>
          {d.series.map((s) => {
            const { record, middle, loser, result } = cells(s);
            const home = sideOf(starters, s, "home");
            const away = sideOf(starters, s, "away");
            return (
              <GoLink key={s.id} className={cx("lck-hub__row lck-hub__series", result && "lck-hub__series--result")} go={seriesGo(s.id)}>
                <span className="lck-hub__when" />
                <Starters starters={home} series={s} side="home" />
                <span className="lck-hub__record lck-hub__record--home num">{record?.(s.home)}</span>
                {code(s.home, "home", loser)}
                <Crest team={s.home} size="scheduleCrest" />
                <span className={cx("lck-hub__time num", home.length + away.length > 0 && "lck-hub__time--lit")}>{middle}</span>
                <Crest team={s.away} size="scheduleCrest" />
                {code(s.away, "away", loser)}
                <span className="lck-hub__record num">{record?.(s.away)}</span>
                <Starters starters={away} series={s} side="away" />
                <span className="lck-hub__go" aria-hidden="true">
                  ›
                </span>
              </GoLink>
            );
          })}
        </div>
      ))}
    </div>
  );
}
