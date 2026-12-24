import { bestOf, DOT, faceOff, GoLink, Table, weekStarts, YOUR_TIME } from "../../parts";
import { seriesGo } from "../../paths";
import type { TeamCode } from "../../fixtures/week3";
import type { FixtureRow } from "./types";
import { WeekCell } from "./WeekCell";
import { WORDS } from "./words";

/** Fixtures: his team's next series, each opening its page, each week's number once, and your time. */
export function FixturesTab({ team, rows }: { team: TeamCode; rows: FixtureRow[] }) {
  const starts = weekStarts(rows);
  return (
    <div className="player-card__fixtures">
      <Table
        label={WORDS.fixtures}
        rows={rows}
        rowKey={(r) => r.id}
        columns={[
          { key: "week", head: WORDS.week, cell: (r) => <WeekCell week={r.week} starts={starts.has(r.id)} /> },
          {
            key: "series",
            head: WORDS.series,
            cell: (r) => (
              <GoLink go={seriesGo(r.id)} className="hover-line hit-target">
                {r.day}
                {DOT}
                <b>{faceOff(team, r.opponent)}</b>
                {DOT}
                {bestOf(r.bestOf)}
              </GoLink>
            ),
          },
          { key: "local", head: YOUR_TIME, figure: true, cell: (r) => r.local },
        ]}
      />
    </div>
  );
}
