import { Crest, cx, Hangul, NONE, pct, SectionHead, signed, Table, TeamCode, type Column } from "../../parts";
import { KOREAN } from "../../../shared/region";
import type { StandingsGroup, StandingsRow } from "./types";
import { STANDINGS_HEADS as HEADS } from "./words";

/** `67%`; a team yet to play shows a dash. */
export const winPct = ({ won, lost }: Pick<StandingsRow, "won" | "lost">) =>
  won + lost === 0 ? NONE : pct(Math.round((won / (won + lost)) * 100));

const columns = (group: StandingsGroup): Column<StandingsRow>[] => [
  { key: "rank", head: "", width: "row", cell: (r) => <span className="lck-hub__rank num">{group.rows.indexOf(r) + 1}</span> },
  {
    key: "team",
    head: HEADS.team,
    cell: (r) => (
      <span className="lck-hub__team">
        <Crest team={r.team} size="crestSmall" />
        <b className="lck-hub__code num">
          <TeamCode team={r.team} />
        </b>
      </span>
    ),
  },
  { key: "w", head: HEADS.won, figure: true, cell: (r) => r.won },
  { key: "l", head: HEADS.lost, figure: true, cell: (r) => r.lost },
  { key: "sw", head: HEADS.gamesWon, figure: true, cell: (r) => r.setsWon },
  { key: "sl", head: HEADS.gamesLost, figure: true, cell: (r) => r.setsLost },
  { key: "diff", head: HEADS.diff, figure: true, cell: (r) => signed(r.setsWon - r.setsLost) },
  { key: "pct", head: HEADS.pct, figure: true, cell: winPct },
  {
    key: "last5",
    head: HEADS.last5,
    figure: true,
    cell: (r) =>
      r.last5.map((result, i) => (
        <span key={i} className={cx("lck-hub__form", result === "L" && "lck-hub__form--lost")}>
          {result}
        </span>
      )),
  },
];

/** Standings: one table per group, in the group's order. */
export function Standings({ groups }: { groups: StandingsGroup[] }) {
  return (
    <div className="lck-hub__groups">
      {groups.map((g) => (
        <section key={g.name}>
          <SectionHead className="lck-hub__title" note={KOREAN ? <Hangul>{g.hangul}</Hangul> : undefined}>{g.name}</SectionHead>
          <div className="lck-hub__standings">
            <Table columns={columns(g)} rows={g.rows} rowKey={(r) => r.team} label={g.name} />
          </div>
        </section>
      ))}
    </div>
  );
}
