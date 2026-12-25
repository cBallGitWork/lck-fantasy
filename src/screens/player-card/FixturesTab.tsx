import { bestOfWords, DOT, faceOff, GoLink, Table, weekStarts, YOUR_TIME } from "../../parts";
import { seriesGo } from "../../paths";
import type { TeamCode } from "../../fixtures/week3";
import type { FixtureRow } from "./card";
import { WeekCell } from "./WeekCell";
import { WORDS } from "./words";

/** Fixtures: his team's next series, each opening its page, each week's number once, its length written out, and your time. */
export function FixturesTab({ team, rows }: { team: TeamCode; rows: FixtureRow[] }) {
  const starts = weekStarts(rows);
  return (
    <div className="player-card__fixtures">
      <Table
        own="player-card__table"
        label={WORDS.fixtures}
        rows={rows}
        rowKey={(r) => r.id}
        rowClass={() => "player-card__series-row"}
        columns={[
          { key: "week", head: WORDS.week, headClass: "player-card__col-games", cell: (r) => <WeekCell week={r.week} starts={starts.has(r.id)} /> },
          {
            key: "series",
            head: WORDS.series,
            className: "player-card__grow",
            headClass: "player-card__grow",
            cell: (r) => (
              <GoLink go={seriesGo(r.id)} className="player-card__fixture hover-line">
                {r.day}
                {DOT}
                <b>{faceOff(team, r.opponent)}</b>
                {DOT}
                {bestOfWords(r.bestOf)}
              </GoLink>
            ),
          },
          { key: "local", head: YOUR_TIME, figure: true, headClass: "player-card__col-kda", cell: (r) => r.local },
        ]}
      />
    </div>
  );
}
