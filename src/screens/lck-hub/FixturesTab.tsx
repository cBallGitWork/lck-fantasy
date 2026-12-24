import { NONE } from "../../parts";
import type { HubStarter, HubWeek } from "./types";
import { SeriesDays, WeekTitle } from "./Week";

/**
 * Fixtures: one week by day (approved/lck-hub/, What binds 3). Each series is mirrored about your time, blue side
 * left, each team's record outside its code under a `W–L` head; one that holds one of your starters is marked
 * (What binds 8).
 */
export function Fixtures({
  week,
  records,
  starters,
  onPrev,
  onNext,
}: {
  week: HubWeek;
  /** Each team's series won and lost, `5–1`. */
  records: Partial<Record<string, string>>;
  /** Your starters, where the week is their lineup's. */
  starters?: readonly HubStarter[];
  onPrev?: () => void;
  onNext?: () => void;
}) {
  return (
    <section>
      <WeekTitle week={week} onPrev={onPrev} onNext={onNext} />
      <SeriesDays series={week.series} starters={starters} heads cells={(s) => ({ record: (team) => records[team] ?? NONE, middle: s.local })} />
    </section>
  );
}
