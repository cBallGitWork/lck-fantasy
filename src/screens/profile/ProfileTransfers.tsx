import { Cake, type Column, cx, DOT, Empty, GoLink, money, NONE, signed, Table, TeamCode, Time, usePhone, weekOfSeason } from "../../parts";
import { cardGo } from "../../paths";
import { ROLE_NAME } from "../../rift";
import type { Transfer, TransferWeek } from "./fixtures";
import { WORDS } from "./words";

/** Between who went out and who came in. */
const ARROW = "→";

/** A swap and its week, whose head sits above the week's first swap. */
type SwapRow = { week: TransferWeek; swap: Transfer };

/** Transfers: each week's swaps by slot, out → in with team and price, the week's cost and points gained. */
export function ProfileTransfers({ weeks }: { weeks: TransferWeek[] }) {
  const phone = usePhone();
  const rows = weeks.flatMap((week) => week.transfers.map((swap): SwapRow => ({ week, swap })));
  if (rows.length === 0) return <Empty title={WORDS.noTransfers} line={WORDS.transfersHeld} />;
  return (
    <section className={cx("profile__transfers", phone && "table__words-narrow")}>
      <Table
        columns={phone ? PHONE_COLUMNS : SWAP_COLUMNS}
        rows={rows}
        rowKey={(r) => `${r.week.week}-${r.week.transfers.indexOf(r.swap)}`}
        subAbove={({ week, swap }) =>
          swap === week.transfers[0]
            ? {
                head: (
                  <>
                    <b>{weekOfSeason(week.week)}</b>
                    {week.at && (
                      <>
                        {DOT}
                        <Time local={week.at.local} />
                      </>
                    )}
                  </>
                ),
                aside: week.cost,
              }
            : undefined
        }
      />
    </section>
  );
}

const SLOT: Column<SwapRow> = { key: "slot", head: WORDS.slot, width: "colSwap", cell: ({ swap }) => <small>{ROLE_NAME[swap.slot]}</small> };
const GAINED: Column<SwapRow> = { key: "gained", head: WORDS.ptsGained, figure: true, width: "colSwap", cell: ({ swap }) => (swap.gained === undefined ? NONE : signed(swap.gained)) };

const outOf = ({ swap }: SwapRow) => (
  <>
    <TeamCode team={swap.out.team} /> <GoLink go={cardGo(swap.out.id, swap.slot === "coach")}>{swap.out.name}</GoLink>
    <Cake id={swap.out.id} name={swap.out.name} /> <small>{money(swap.out.priceM)}</small>
  </>
);
const inOf = ({ swap }: SwapRow) => (
  <>
    <TeamCode team={swap.in.team} />{" "}
    <GoLink className="profile__name" go={cardGo(swap.in.id, swap.slot === "coach")}>
      {swap.in.name}
      <Cake id={swap.in.id} name={swap.in.name} />
    </GoLink>{" "}
    <small>{money(swap.in.priceM)}</small>
  </>
);

const SWAP_COLUMNS: Column<SwapRow>[] = [
  SLOT,
  { key: "out", head: WORDS.out, width: "colOut", cell: outOf },
  { key: "arrow", head: "", width: "colArrow", cell: () => ARROW },
  { key: "in", head: WORDS.in, width: "colIn", cell: inOf },
  { key: "space", head: "", cell: () => null },
  GAINED,
];

/** On a phone a swap is two lines, who came in under who went out. */
const PHONE_COLUMNS: Column<SwapRow>[] = [
  { ...SLOT, width: undefined },
  {
    key: "swap",
    head: `${WORDS.out} ${ARROW} ${WORDS.in}`,
    cell: (row) => (
      <>
        <span className="profile__swap">{outOf(row)}</span>
        <span className="profile__swap">
          {ARROW} {inOf(row)}
        </span>
      </>
    ),
  },
  { ...GAINED, width: undefined },
];
