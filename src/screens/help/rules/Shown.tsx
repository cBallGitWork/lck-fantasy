import type { ReactNode } from "react";
import { DIVISION_NUMERAL, LineMark, LineSquare, NONE, signed, tierName, type MarkKind } from "../../../parts";
import { ROLE_NAME, RoleIcon, RIFT_SLOT_OF, type SlotKey } from "../../../rift";
import { COACH_PICK, coachRows, playerRows, STAR, tierFloors, tierRows, type CoachRow, type HelpData, type PlayerRow } from "../facts";
import { COACH_STAT, coachLine, mostIn, playerLine, playerStat, TIER_HEAD, tierFloorLine, type Block } from "../words";
import { Named, SumTile } from "./SumTile";
import { BENCH_WORDS, SALE } from "./words";

/** Each scoring line's mark: the one Series draws, or its letter where it has none. */
const PLAYER_MARK: Record<PlayerRow["line"], MarkKind | { letter: string }> = {
  kills: { letter: "K" },
  deaths: { letter: "D" },
  assists: { letter: "A" },
  goldLeadAt: "gold",
  multikill: "multi",
  soloKill: "solo",
  firstBlood: "blood",
  deathless: "deathless",
  steal: "steal",
};
const COACH_MARK: Record<CoachRow["line"], MarkKind | { letter: string }> = {
  firstTower: "tower",
  mostDrakes: "drake",
  mostBarons: "baron",
  mostElders: "elder",
  quickWin: "quick",
  seriesWin: { letter: "W" },
  seriesLoss: { letter: "L" },
};

const Mark = ({ of }: { of: MarkKind | { letter: string } }) => (typeof of === "string" ? <LineMark kind={of} square /> : <LineSquare><span aria-hidden="true">{of.letter}</span></LineSquare>);

/** A scoring line: its mark and name over its words on a phone, beside them on a desk; the most it gives in a game; its points in the last column. */
function ScoreRow({ mark, name, words, most, points }: { mark: MarkKind | { letter: string }; name: string; words: string; most?: string; points: number }) {
  return (
    <tr>
      <td className="help__mark">
        <Mark of={mark} />
      </td>
      <th scope="row" className="help__stat">
        {name}
      </th>
      <td className="help__does">{words}</td>
      <td className="help__most">{most}</td>
      <td className="help__pts num">{signed(points)}</td>
    </tr>
  );
}

const ScoreTable = ({ children }: { children: ReactNode }) => (
  <table className="help__score">
    <tbody>{children}</tbody>
  </table>
);

/** The players' lines, what takes points after what gives them. */
function PlayerPoints({ data }: { data: HelpData }) {
  const rows = playerRows(data.player);
  return (
    <ScoreTable>
      {[...rows.filter((row) => row.points > 0), ...rows.filter((row) => row.points <= 0)].map((row) => (
        <ScoreRow key={playerStat(row)} mark={PLAYER_MARK[row.line]} name={playerStat(row)} words={playerLine(row)} most={"cap" in row ? mostIn(row.cap) : undefined} points={row.points} />
      ))}
    </ScoreTable>
  );
}

function CoachPoints({ data }: { data: HelpData }) {
  const { game, series } = coachRows(data.coach, data.series);
  return (
    <ScoreTable>
      {[...game, ...series].map(({ line, points }) => (
        <ScoreRow key={line} mark={COACH_MARK[line]} name={COACH_STAT[line]} words={coachLine(line, data.coach.quickWin.underMinutes)} points={points} />
      ))}
    </ScoreTable>
  );
}

/** A coach pick as it looks: his team's shirt, its code and his name. */
function CoachShown() {
  return (
    COACH_PICK && (
      <div className="help__sum">
        <SumTile team={COACH_PICK.team} />
        <Named team={COACH_PICK.team} name={COACH_PICK.name}>
          {ROLE_NAME.coach}
        </Named>
      </div>
    )
  );
}

/** The bench order at work: a missing Top, a Support with no gap to fill, then a Top who comes on. */
function BenchShown() {
  const out: SlotKey = RIFT_SLOT_OF.top;
  const first: SlotKey = RIFT_SLOT_OF.support;
  const tiles = [
    { role: out, name: ROLE_NAME[out], says: BENCH_WORDS.missing, on: false },
    { role: first, name: BENCH_WORDS.order(1), says: `${ROLE_NAME[first]}: ${BENCH_WORDS.noGap}`, on: false },
    { role: out, name: BENCH_WORDS.order(2), says: `${ROLE_NAME[out]}: ${BENCH_WORDS.comesOn}`, on: true },
  ];
  return (
    <ul className="help__subs">
      {tiles.map(({ role, name, says, on }) => (
        <li key={name} className={on ? "help__sub help__sub--on" : "help__sub"}>
          <RoleIcon role={role} solid unread className="help__sub-icon" />
          <b>{name}</b>
          <span>{says}</span>
        </li>
      ))}
    </ul>
  );
}

/** What a player bought at one price sells for after a rise, and after a fall. */
function SellingShown() {
  return (
    <table className="help__figures help__figures--sale">
      <thead>
        <tr>
          <th>
            {STAR.team} {STAR.name}, {SALE.bought}
          </th>
          <th>{SALE.now}</th>
          <th>{SALE.get}</th>
        </tr>
      </thead>
      <tbody>
        {SALE.rows.map(({ up, now, get }) => (
          <tr key={now}>
            <td>
              <span className={up ? "rise" : "fall"}>{SALE.move}</span>
            </td>
            <td className="num">{now}</td>
            <td className="num">
              <b>{get}</b>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The places the top tiers hold however few play, then each divided tier's cut-offs, its lowest division first; a tier with no divisions has its one over the section (What binds 12). */
function DivisionsShown({ data }: { data: HelpData }) {
  const floors = tierFloorLine(tierFloors(data.tiers));
  const rows = tierRows(data.tiers).filter(({ tops }) => tops.length > 1);
  return (
    <>
      {floors && <p className="help__p">{floors}</p>}
      <table className="help__figures help__figures--tiers">
        <thead>
          <tr>
            <th>{TIER_HEAD}</th>
            {[...DIVISION_NUMERAL].reverse().map((numeral) => (
              <th key={numeral}>{numeral}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ tier, tops }) => (
            <tr key={tier}>
              <th scope="row">{tierName({ tier, division: null })}</th>
              {[...DIVISION_NUMERAL.keys()].reverse().map((division) => (
                <td key={division} className="num">
                  {tops[division] ?? NONE}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

const SHOWN = { coach: CoachShown, bench: BenchShown, selling: SellingShown, divisions: DivisionsShown, playerPoints: PlayerPoints, coachPoints: CoachPoints };

/** What a rule shows under its words. */
export function Shown({ what, data }: { what: Extract<Block, { shown: string }>["shown"]; data: HelpData }) {
  const Part = SHOWN[what];
  return <Part data={data} />;
}
