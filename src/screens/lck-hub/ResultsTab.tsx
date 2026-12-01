import { Crest, cx, GoLink, score } from "../../parts";
import { seriesGo } from "../../paths";
import type { HubWeek } from "./types";
import { ByDay, WeekTitle } from "./Week";

const team = (code: string, won: boolean) => <b className={cx("lck-hub__code", "num", !won && "lck-hub__loser")}>{code}</b>;

/** Results: one week by day; each team's crest by its code (spec/13-korean-touches.md:29), the winner bold, the loser in plain weight, then `›`; the whole row opens the Series page. */
export function Results({ week, bestOf, onPrev, onNext }: { week: HubWeek; bestOf: number; onPrev?: () => void; onNext?: () => void }) {
  return (
    <section>
      <WeekTitle week={week} bestOf={bestOf} onPrev={onPrev} onNext={onNext} />
      <ByDay
        series={week.series}
        row={(s) => {
          if (!s.score) throw new Error(`Result ${s.id} has no score`);
          const [home, away] = s.score;
          return (
            <GoLink key={s.id} className={cx("lck-hub__series", "lck-hub__series--result")} go={seriesGo(s.id)}>
              <span className="lck-hub__home">
                {team(s.home, home > away)}
                <Crest team={s.home} size="roleIcon" />
              </span>
              <span className="lck-hub__score num">
                {score(s.score)}
              </span>
              <span className="lck-hub__away">
                <Crest team={s.away} size="roleIcon" />
                {team(s.away, away > home)}
              </span>
              <span className="lck-hub__go">›</span>
            </GoLink>
          );
        }}
      />
    </section>
  );
}
