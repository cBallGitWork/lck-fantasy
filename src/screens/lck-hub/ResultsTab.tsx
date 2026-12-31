import type { HubWeek } from "./types";
import { SeriesDays, WeekTitle } from "./Week";

/** Results: one week by day, in Fixtures' row (What binds 4): the score where the time stood, the loser quiet; the whole row opens the Series page. */
export function Results({ week, onPrev, onNext }: { week: HubWeek; onPrev?: () => void; onNext?: () => void }) {
  return (
    <section>
      <WeekTitle week={week} onPrev={onPrev} onNext={onNext} />
      <SeriesDays results series={week.series} />
    </section>
  );
}
