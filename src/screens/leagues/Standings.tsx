import { count, Crest, cx, Flag, GoLink, Hint, HINTS, NONE, ordinal, OutlinedKey, PlayerName, RankMove, Table, TierTag, type Column, weekName } from "../../parts";
import { profileGo } from "../../paths";
import "./Standings.css";
import "./StandingsNarrow.css";
import type { OffTableMember, Removable, StandingRow, Standings as StandingsData } from "./types";
import { MINE, useFindMe } from "./useFindMe";
import { chaseText, removeLabel, WORDS } from "./words";

/** Ranks drawn as the podium's squares: gold, silver and bronze (plate.md, Colour). */
const PODIUM = 3;

/** A rank past this takes the wider Rank and move columns: Overall's, a country's, a team's. */
const SHORT_RANK = 999;

/** The class that draws a league's table the page's own way (the Table part's `own`). */
export const TABLE = "leagues__table";

/** Each column's class, on its head and its cells: the page sets every column's width and place by it. */
export const COLUMN = {
  rank: "leagues__c-rank",
  move: "leagues__c-move",
  tier: "leagues__c-tier",
  name: "leagues__c-name",
  captain: "leagues__c-captain",
  week: "leagues__c-week",
  split: "leagues__c-split",
  total: "leagues__c-total",
  remove: "leagues__c-remove",
  supports: "leagues__c-supports",
} as const;

/** Remove a manager: a Remove key on every row but yours, and the row picked for the confirm. */
export interface Removing {
  onPick: (manager: Removable) => void;
  picked?: string;
}

/** A row's Remove key, named for a reader with the team it removes. */
const removeKey = (manager: Removable, removing: Removing) => (
  <OutlinedKey small label={removeLabel(manager.team)} onClick={() => removing.onPick(manager)}>
    {WORDS.remove}
  </OutlinedKey>
);

/**
 * A league's table (approved/leagues/, What binds 5 to 10 and 20): thin ruled rows, no box. Rank (1 to 3 on the podium's
 * squares), the move on its chip, the tier on Overall's season table, the manager's flag and his team's name, never his
 * own (spec/08; your row lifted, with a bar of ink at its left and its chase tag), then once the deadline has passed the Captain and the week's points;
 * the split's on a group's table; the total; and `›`: the whole row opens the manager's page, its team's name the link. While
 * the maker removes a manager no row opens, and `Remove` stands in the `›`'s place. While `finding`, your row is brought
 * into view (Find me). On a narrow window a row
 * is two lines, Overall's tier at the second's end, Remove in the week and total's place; a table with a split keeps its one line.
 */
export function Standings({
  table,
  week,
  deadlinePassed,
  tiered,
  removing,
  finding = false,
  onFound,
}: {
  table: StandingsData;
  week: number;
  deadlinePassed: boolean;
  tiered: boolean;
  removing?: Removing;
  finding?: boolean;
  onFound?: () => void;
}) {
  useFindMe(finding, onFound);
  const { rows } = table;
  const removeColumn: Column<StandingRow>[] = removing
    ? [
        {
          key: "remove",
          head: "",
          className: COLUMN.remove,
          headClass: COLUMN.remove,
          cell: (r) => !r.mine && removeKey(r, removing),
        },
      ]
    : [];
  const twoLines = !table.splitColumn;
  return (
    <Table
      own={cx(TABLE, twoLines && `${TABLE}--lines`, tiered && `${TABLE}--tiered`, removing ? `${TABLE}--removing` : `${TABLE}--opens`, table.splitColumn && `${TABLE}--split`, rows.some((r) => r.rank > SHORT_RANK) && `${TABLE}--long-ranks`)}
      columns={[...columns(week, deadlinePassed, tiered, table.splitColumn, rows.some((r) => r.captains), !removing), ...removeColumn]}
      rows={rows}
      rowKey={(r) => String(r.rank)}
      rowClass={(r) => cx(r.mine && MINE, r.managerId === removing?.picked && "leagues__picked")}
      open={removing ? undefined : { wholeRow: true, className: "leagues__go" }}
    />
  );
}

/**
 * While the maker removes a manager, the members with no row on the table yet, each by flag and team name with its Remove
 * key, in the table's columns with no head: every member but the maker before the league's first counted gameweek, then
 * only a manager new to the game whose first gameweek hasn't counted (spec/08, Private leagues; #1055).
 */
export function OffTable({ members, removing }: { members: readonly OffTableMember[]; removing: Removing }) {
  const blank = () => null;
  return (
    <Table
      own={cx(TABLE, `${TABLE}--lines`, `${TABLE}--removing`)}
      columns={[
        column<OffTableMember>("rank", undefined, blank),
        column<OffTableMember>("move", undefined, blank),
        column<OffTableMember>("name", undefined, Name, { fullText: (m) => m.team }),
        column<OffTableMember>("remove", undefined, (m) => removeKey(m, removing)),
      ]}
      rows={[...members]}
      rowKey={(m) => m.managerId}
      rowClass={(m) => (m.managerId === removing.picked ? "leagues__picked" : undefined)}
    />
  );
}

/** A column with its class on its head and its cells. */
export const column = <R = StandingRow,>(key: keyof typeof COLUMN, head: string | undefined, cell: Column<R>["cell"], more: Partial<Column<R>> = {}): Column<R> => ({
  key,
  head,
  cell,
  className: COLUMN[key],
  headClass: COLUMN[key],
  ...more,
});

function columns(week: number, deadlinePassed: boolean, tiered: boolean, splitColumn: string | undefined, captains: boolean, opens: boolean): Column<StandingRow>[] {
  return [
    column("rank", WORDS.rank, Rank),
    column("move", "", (r) => <RankMove move={r.move} className={r.move ? "leagues__moved" : "leagues__held"} />),
    ...(tiered
      ? [
          column("tier", WORDS.tier, (r) =>
            r.tier ? (
              <Hint line={HINTS.tier}>
                <TierTag tier={r.tier} className="leagues__tier" nameClass="leagues__tier-name" />
              </Hint>
            ) : (
              NONE
            ),
          ),
        ]
      : []),
    column("name", WORDS.team, (r) => <Name {...r} opens={opens} />, { fullText: (r) => r.team }),
    ...(deadlinePassed
      ? [...(captains ? [column("captain", WORDS.captain, Captains, { fullText: (r) => (r.captains ?? []).map(({ team, name }) => `${team} ${name}`).join(", ") })] : []), column("week", weekName(week), (r) => r.week, { figure: true })]
      : []),
    ...(splitColumn ? [column("split", splitColumn, (r) => (r.split === undefined ? NONE : count(r.split)), { figure: true })] : []),
    column("total", WORDS.total, (r) => count(r.total), { figure: true }),
  ];
}

/** A rank (`4th`), 1st to 3rd on the podium's filled squares. */
function Rank({ rank }: StandingRow) {
  return <span className={cx("leagues__rank num", rank <= PODIUM && `leagues__pod leagues__pod--${rank}`)}>{ordinal(rank)}</span>;
}

/** Team: where the row `opens`, the name is its link to the manager's page. The manager's flag first, so the flags line up (plate.md, A flag), then his team's name alone, never his own (spec/08), then your row's chase tag as a filled chip. A long name wraps before it is cut; a row that cuts it holds it whole on hover (the column's `fullText`). */
export function Name({ opens = false, ...row }: OffTableMember & Partial<Pick<StandingRow, "chase">> & { opens?: boolean }) {
  return (
    <span className="leagues__name">
      <Flag country={row.country} className="leagues__flag" />
      <span className="leagues__who">
        {opens ? (
          <GoLink go={profileGo(row.managerId)} className="leagues__team">
            {row.team}
          </GoLink>
        ) : (
          <b className="leagues__team">{row.team}</b>
        )}
        {row.chase && <span className="leagues__chase">{chaseText(row.chase)}</span>}
      </span>
    </span>
  );
}

/** A manager's Captain: his team's bar, crest and code, then his name; every crest in one box, so the codes line up. No crest on a phone. Under Double Captain, both, one under the other, or side by side in a two-line row wide enough. */
function Captains({ captains = [] }: StandingRow) {
  if (captains.length === 0) return NONE;
  return (
    <span className="leagues__captains">
      {captains.map((captain) => (
        <PlayerName
          key={captain.name}
          team={captain.team}
          id={captain.id}
          name={captain.name}
          className="leagues__captain"
          mark={
            <span className="leagues__captain-crest">
              <Crest team={captain.team} size="leaguesCrest" />
            </span>
          }
          classes={{ bar: "leagues__captain-bar", team: "leagues__captain-team", name: "leagues__captain-name" }}
        />
      ))}
    </span>
  );
}
