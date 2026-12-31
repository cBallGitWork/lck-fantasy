import { seriesGo } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { Table } from "../display/Table";
import { bestOfWords } from "../text/figures";
import { beyondStrip, type StripNext } from "../display/SeriesStrip";
import { Versus } from "../display/Versus";
import { weekStarts } from "../util/weeks";
import { CARD_WORDS, DOT, HEADS, weekNo, YOUR_TIME } from "../words";
import type { CardFixture } from "./types";

/** Fixtures: his team's next series, each opening its page, each week's number once, its length written out where it is known, and your time. They start after the strip's `next`, or are the strip's own when there are no more. */
export function CardFixtures({ fixtures, next }: { fixtures: CardFixture[]; next: readonly StripNext[] }) {
  const beyond = beyondStrip(fixtures, next);
  const rows = beyond.length > 0 ? beyond : fixtures;
  const starts = weekStarts(rows);
  return (
    <div className="full-card__fixtures">
      <Table
        own="full-card__table full-card__table--strip"
        label={CARD_WORDS.fixtures}
        rows={rows}
        rowKey={(r) => r.id}
        rowClass={() => "full-card__series-row"}
        columns={[
          { key: "week", head: HEADS.week, headClass: "full-card__col-games", cell: (r) => starts.has(r.id) && <span className="full-card__quiet">{weekNo(r.week)}</span> },
          {
            key: "series",
            head: HEADS.series,
            className: "full-card__grow",
            headClass: "full-card__grow",
            cell: (r) => (
              <GoLink go={seriesGo(r.id)} className="full-card__fixture">
                <span className="full-card__day">{r.day}</span>
                <Versus team={r.opponent} />
                {r.bestOf !== undefined && `${DOT}${bestOfWords(r.bestOf)}`}
              </GoLink>
            ),
          },
          { key: "local", head: YOUR_TIME, figure: true, headClass: "full-card__col-kda", cell: (r) => r.local },
        ]}
      />
    </div>
  );
}
