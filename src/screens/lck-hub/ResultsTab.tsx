import { score } from "../../parts";
import type { HubWeek } from "./types";
import { SeriesDays, WeekTitle } from "./Week";

/** Results: one week by day, in Fixtures' row (What binds 4): the score where the time stood, the winner bold, the loser in plain weight, then `›`; the whole row opens the Series page. */
export function Results({ week, onPrev, onNext }: { week: HubWeek; onPrev?: () => void; onNext?: () => void }) {
  return (
    <section>
      <WeekTitle week={week} onPrev={onPrev} onNext={onNext} />
      <SeriesDays
        series={week.series}
        cells={(s) => {
          if (!s.score) throw new Error(`Result ${s.id} has no score`);
          const [home, away] = s.score;
          return { middle: score(s.score), result: true, loser: home > away ? "away" : away > home ? "home" : undefined };
        }}
      />
    </section>
  );
}
