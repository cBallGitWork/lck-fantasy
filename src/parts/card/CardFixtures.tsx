import { seriesGo } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { Table } from "../display/Table";
import { bestOfWords } from "../text/figures";
import { weekStarts } from "../util/weeks";
import { CARD_WORDS, DOT, faceOff, HEADS, YOUR_TIME } from "../words";
import type { CardFixture } from "./types";

/** Fixtures: his team's next series, each opening its page, each week's number once, its length written out, and your time. */
export function CardFixtures({ team, rows }: { team: string; rows: CardFixture[] }) {
  const starts = weekStarts(rows);
  return (
    <div className="full-card__fixtures">
      <Table
        own="full-card__table"
        label={CARD_WORDS.fixtures}
        rows={rows}
        rowKey={(r) => r.id}
        rowClass={() => "full-card__series-row"}
        columns={[
          { key: "week", head: HEADS.week, headClass: "full-card__col-games", cell: (r) => starts.has(r.id) && <span className="full-card__quiet">{r.week}</span> },
          {
            key: "series",
            head: HEADS.series,
            className: "full-card__grow",
            headClass: "full-card__grow",
            cell: (r) => (
              <GoLink go={seriesGo(r.id)} className="full-card__fixture hover-line">
                {r.day}
                {DOT}
                <b>{faceOff(team, r.opponent)}</b>
                {DOT}
                {bestOfWords(r.bestOf)}
              </GoLink>
            ),
          },
          { key: "local", head: YOUR_TIME, figure: true, headClass: "full-card__col-kda", cell: (r) => r.local },
        ]}
      />
    </div>
  );
}
