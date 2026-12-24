import type { ReactNode } from "react";
import { bestOf, DOT, SectionHead, WeekStep } from "../../parts";
import type { HubSeries, HubWeek } from "./types";

/** `‹ Week 4 ›  20–24 Jan · Bo3`: an arrow is off where there is no week that way. */
export function WeekTitle({ week, onPrev, onNext }: { week: HubWeek; onPrev?: () => void; onNext?: () => void }) {
  return (
    <SectionHead className="lck-hub__title" note={[week.dates, week.bestOf && bestOf(week.bestOf)].filter(Boolean).join(DOT)}>
      <WeekStep prev={onPrev} next={onNext}>
        {week.label}
      </WeekStep>
    </SectionHead>
  );
}

/** The week's series by day, in the order given: `Wed 20 Jan`, then that day's rows. */
export function ByDay({ series, row }: { series: readonly HubSeries[]; row: (s: HubSeries) => ReactNode }) {
  const days: { day: string; date: string; series: HubSeries[] }[] = [];
  for (const s of series) {
    const last = days.at(-1);
    if (last?.date === s.date) last.series.push(s);
    else days.push({ day: s.day, date: s.date, series: [s] });
  }
  return (
    <>
      {days.map((d) => (
        <div key={d.date} className="lck-hub__day">
          <b className="lck-hub__day-name">
            {d.day}
            <small className="lck-hub__day-date quiet">{d.date}</small>
          </b>
          <div>{d.series.map(row)}</div>
        </div>
      ))}
    </>
  );
}
