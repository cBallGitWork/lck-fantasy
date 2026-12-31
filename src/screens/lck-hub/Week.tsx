import type { ReactNode } from "react";
import { bestOfWords, DOT, score, SectionHead, SeriesMirror, WeekStep, type MirrorSeries, type MirrorStarter } from "../../parts";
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

/** A starter as the shared row marks him: his icon, the Captain's C, his news on this series' day. */
const markOf = (starter: HubStarter, series: HubSeries): MirrorStarter => ({
  team: starter.team,
  name: starter.name,
  role: ROLE_NAME[starter.role],
  icon: <RoleIcon role={starter.role} solid unread />,
  captain: starter.captain,
  ...(starter.news?.day === series.day && { news: starter.news.flag }),
});

/** The week's series by day, in the row Home, Pick Team and Points draw, a size up (SeriesMirror, `big`). `results` puts
 *  the scores in the middle and the loser quiet; without it the middle is the time, though a series may be under way. */
export function SeriesDays({
  series,
  starters = [],
  records,
  results = false,
}: {
  series: readonly HubSeries[];
  starters?: readonly HubStarter[];
  records?: (team: string) => ReactNode;
  results?: boolean;
}) {
  const rows = series.map(({ score: played, ...one }): MirrorSeries => {
    const ended = results ? played : undefined;
    const [home, away] = ended ?? [0, 0];
    return {
      ...one,
      ...(ended && { result: score(ended) }),
      ...(home !== away && { lost: home > away ? ("away" as const) : ("home" as const) }),
      starters: starters.filter(({ team }) => team === one.home || team === one.away).map((starter) => markOf(starter, one)),
    };
  });
  return <SeriesMirror big series={rows} records={records && { head: WORDS.record, of: records }} />;
}
