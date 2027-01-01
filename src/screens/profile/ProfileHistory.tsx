import { type Column, DOT, NONE, ordinal, orNone, pointsOrNone, RankMove, SectionHead, signed, Table, TierTag, usePhone, weekOfSeason } from "../../parts";
import type { HistoryRow, PastSeason } from "./fixtures";
import { countOrNone, moneyOrNone } from "./format";
import { WORDS } from "./words";

const COLUMNS: Column<HistoryRow>[] = [
  { key: "week", head: WORDS.week, cell: (r) => weekOfSeason(r.week) },
  { key: "pts", head: WORDS.pts, figure: true, cell: (r) => pointsOrNone(r.points) },
  { key: "total", head: WORDS.total, figure: true, cell: (r) => countOrNone(r.total) },
  { key: "weekRank", head: WORDS.weekRank, figure: true, cell: (r) => orNone(r.weekRank, ordinal) },
  { key: "overall", head: WORDS.overall, figure: true, cell: (r) => orNone(r.overall, ordinal) },
  { key: "move", head: WORDS.move, figure: true, cell: (r) => <RankMove move={r.move} /> },
  { key: "transfers", head: WORDS.transfers, figure: true, cell: (r) => countOrNone(r.transfers) },
  { key: "cost", head: WORDS.cost, figure: true, cell: (r) => (r.cost ? signed(-r.cost) : NONE) },
  { key: "bank", head: WORDS.bank, figure: true, cell: (r) => moneyOrNone(r.bankM) },
  { key: "value", head: WORDS.value, figure: true, cell: (r) => moneyOrNone(r.valueM) },
  { key: "buff", head: WORDS.buff, cell: (r) => r.buff ?? NONE },
];

/** What a phone's row keeps; the rest is its second line (`restOf`), so nothing is off the screen's side. */
const PHONE = ["week", "pts", "total", "overall"];

/** A phone's second line: the move, the buff, then each figure the week has, named: `Week rank 4,211th · Transfers 2`. */
function restOf({ move, weekRank, transfers, cost, bankM, valueM, buff }: HistoryRow) {
  const figures = [
    [WORDS.weekRank, weekRank === undefined ? undefined : ordinal(weekRank)],
    [WORDS.transfers, transfers === undefined ? undefined : countOrNone(transfers)],
    [WORDS.cost, cost ? signed(-cost) : undefined],
    [WORDS.bank, bankM === undefined ? undefined : moneyOrNone(bankM)],
    [WORDS.value, valueM === undefined ? undefined : moneyOrNone(valueM)],
  ].flatMap(([label, figure]) => (figure === undefined ? [] : [`${label} ${figure}`]));
  return (
    <div className="profile__week-rest">
      {move !== undefined && <RankMove move={move} />}
      {buff && <b>{buff}</b>}
      {figures.map((figure) => (
        <span key={figure}>{figure}</span>
      ))}
    </div>
  );
}

/** Past seasons, as FPL's: each ended season's final tier and rank on Overall (spec/08). */
const SEASON_COLUMNS: Column<PastSeason>[] = [
  { key: "season", head: WORDS.season, cell: (r) => r.season },
  { key: "tier", head: WORDS.tier, cell: (r) => <TierTag tier={r.tier} /> },
  { key: "rank", head: WORDS.rank, figure: true, cell: (r) => ordinal(r.rank) },
];

/** History: each week's points, total, ranks, transfers, their cost, bank, value and buff; then the buffs left; then past seasons, once one has ended. */
export function ProfileHistory({
  rows,
  buffsLeft,
  pastSeasons,
  onOpenWeek,
}: {
  rows: HistoryRow[];
  buffsLeft: string[];
  pastSeasons: PastSeason[];
  onOpenWeek: (week: number) => void;
}) {
  const phone = usePhone();
  return (
    <section>
      {/* On a narrow window its columns are as wide as their words, and it scrolls sideways in its own box, the week staying put; a phone's row is two lines, and all of it fits. */}
      <div className="profile__history table__words-narrow table__fit">
        <Table
          columns={phone ? COLUMNS.filter(({ key }) => PHONE.includes(key)) : COLUMNS}
          rows={rows}
          rowKey={(r) => String(r.week)}
          open={{ name: (r) => weekOfSeason(r.week), onOpen: (r) => onOpenWeek(r.week) }}
          label={WORDS.history}
          {...(phone ? { rowBelow: (r: HistoryRow) => ({ className: "profile__week-more", cell: restOf(r) }) } : { stickyFirst: true })}
        />
      </div>
      <p className="profile__left">
        {WORDS.buffsLeft} <b>{buffsLeft.length > 0 ? buffsLeft.join(DOT) : NONE}</b>
      </p>
      {pastSeasons.length > 0 && (
        <>
          <SectionHead band className="profile__past">{WORDS.pastSeasons}</SectionHead>
          <Table columns={SEASON_COLUMNS} rows={pastSeasons} rowKey={(r) => r.season} label={WORDS.pastSeasons} />
        </>
      )}
    </section>
  );
}
