import { Crest, plural, Table, usePhone } from "../../parts";
import "./Members.css";
import { Pager } from "./Pager";
import { PAGE_SIZE, pagesOf } from "./server";
import { column, Name, TABLE } from "./Standings";
import type { LeagueMember, ScoringWeek } from "./types";
import { MINE, useFindMe } from "./useFindMe";
import { weekStartsOn, WORDS } from "./words";

/**
 * Who is in a private league before it has a table (approved/leagues/, 1440-soon.png; Craig, 1 Jan 2027): how many and when
 * it starts, then each manager by his flag, his team's name and the team he supports, never his own name (spec/08). Yours
 * first, lifted. A row opens his page.
 */
export function Members({
  members,
  starts,
  page,
  onPage,
  onFindMe,
  finding = false,
  onFound,
}: {
  members: readonly LeagueMember[];
  starts?: ScoringWeek;
  page: number;
  onPage: (page: number) => void;
  onFindMe: () => void;
  finding?: boolean;
  onFound?: () => void;
}) {
  useFindMe(finding, onFound);
  const crest = usePhone() ? "crestCell" : "leaguesCrest";
  const pages = pagesOf(members.length);
  return (
    <>
      <p className="leagues__starts num">
        <b>{plural(members.length, WORDS.manager)}</b>
        {starts && <span>{weekStartsOn(starts.week, starts.starts)}</span>}
      </p>
      <Table
        own={`${TABLE} ${TABLE}--opens ${TABLE}--members`}
        columns={[
          column<LeagueMember>("name", WORDS.team, (m) => <Name {...m} opens />, { fullText: (m) => m.team }),
          column<LeagueMember>("supports", WORDS.supports, (m) => (
            <span className="leagues__supports">
              <Crest team={m.supports} size={crest} />
              {m.supports}
            </span>
          )),
        ]}
        rows={members.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
        rowKey={(m) => m.managerId}
        rowClass={(m) => (m.mine ? MINE : undefined)}
        open={{ wholeRow: true, className: "leagues__go" }}
      />
      {pages > 1 && <Pager pages={pages} page={page} onPage={onPage} onFindMe={onFindMe} />}
    </>
  );
}
