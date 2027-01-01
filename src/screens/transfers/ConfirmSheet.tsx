import { CAPTAIN_MARK, CaptainMark, cx, Deadline, formatWon, hitPts, MainAction, Modal, PlayerName, RegionBadge, SheetKeys, ShirtTile, usePhone, WarningTriangle } from "../../parts";
import { REGION, REGION_KEY } from "../../../shared/region";
import { ROLE_NAME, slotWords, SQUAD_SLOTS, type SquadSlot } from "../../rift";
import type { CaptainMove } from "./lineup";
import type { ListPlayer, Move } from "./plan";
import { confirmThese, extraTransfers, fromTo, was, WORDS } from "./words";
import "./confirm.css";

/** The names' own classes here, which set their sizes. */
const TRADED = { className: "transfers__trade-who", classes: { name: "transfers__trade-name" } };

/** From this many transfers up each is one slim row, sooner on a phone, so none hides under the figures. */
const SLIM_FROM = { desk: 4, phone: 3 } as const;

/** One side of a transfer: his shirt on his team's colour, what he plays, and his name and price on a plate; the one going is faded, the one coming on white. */
function Side({ which, player, slot, plated, slim }: { which: "out" | "in"; player: ListPlayer; /** The slot he leaves. */ slot?: SquadSlot; /** What he plays stands on the plate, with his price. */ plated: boolean; slim: boolean }) {
  const { icon, role } = slotWords(slot ?? player.role, player.role);
  const plays = (
    <span className="transfers__trade-role">
      {icon}
      {/* A phone's slim row has no room for both words. */}
      {slim && plated && slot === "flex" ? ROLE_NAME.flex : role}
    </span>
  );
  return (
    <div className={`transfers__trade-side transfers__trade-side--${which}`}>
      <ShirtTile team={player.team} size="trade" className="transfers__trade-tile" />
      <span className={cx("transfers__trade-tag", slim && "unseen")}>
        {WORDS[which]}
        {!plated && plays}
      </span>
      <div className="transfers__trade-plate on-plate">
        <PlayerName team={player.team} id={player.id} name={player.name} {...TRADED} />
        <span className="transfers__trade-facts">
          <b className="num">{formatWon(player.priceWon)}</b>
          {plated && plays}
        </span>
      </div>
    </div>
  );
}

/** What the transfers leave: the free ones, or the buff that frees them, and the budget. */
export interface ConfirmFigures {
  /** The points these cost, and how many extra transfers they pay for. */
  hit: number;
  extra: number;
  /** Free transfers before and after; null in an unlimited week. */
  free: { from: number; to: number } | null;
  /** The buff on this week that makes them free. */
  buff?: string;
  /** Both null with no budget. */
  bankFrom: number | null;
  bankTo: number | null;
}

/**
 * The confirm window (approved/transfers/, What binds 16): the region, the week and its deadline on the band's colour;
 * each transfer in two halves on the teams' own colours, in the lineup's order; the C's move where a Captain is sold
 * (spec/04); the cost, the free transfers and the budget; then Back and Confirm, always in sight while a long list scrolls.
 */
export function ConfirmSheet({
  transfers,
  captains,
  figures: { hit, extra, free, buff, bankFrom, bankTo },
  week,
  deadline,
  sending,
  onBack,
  onConfirm,
}: {
  transfers: (Move & { in: ListPlayer })[];
  /** Each Captain these sell and who takes his C; none sold, none. */
  captains: CaptainMove[];
  figures: ConfirmFigures;
  /** `Week 4`. */
  week: string;
  deadline: { local: string };
  /** The confirm is on its way: the key is off, so it goes once. */
  sending?: boolean;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const phone = usePhone();
  const slim = transfers.length >= SLIM_FROM[phone ? "phone" : "desk"];
  const inOrder = [...transfers].sort((a, b) => SQUAD_SLOTS.indexOf(a.out.slot) - SQUAD_SLOTS.indexOf(b.out.slot));
  const noBudget = bankFrom === null || bankTo === null;
  return (
    <Modal
      kind="sheet"
      title={WORDS.sheetTitle}
      onClose={onBack}
      tall
      head={
        <>
          <RegionBadge region={REGION_KEY} />
          <b>{REGION.name}</b> {week}
          <span className="transfers__sheet-deadline">
            <Deadline local={deadline.local} />
          </span>
        </>
      }
    >
      {slim && (
        <div className="transfers__trade-heads" aria-hidden="true">
          <span>{WORDS.out}</span>
          <span>{WORDS.in}</span>
        </div>
      )}
      <ul className={cx("transfers__trades", slim ? "transfers__trades--slim" : transfers.length > 1 && "transfers__trades--many")}>
        {inOrder.map((t) => (
          <li key={t.out.slot} className="transfers__trade">
            <Side which="out" player={t.out} slot={t.out.slot} plated={phone || slim} slim={slim} />
            <span className="transfers__trade-arrow" role="img" aria-label={WORDS.for}>
              →
            </span>
            <Side which="in" player={t.in} plated={phone || slim} slim={slim} />
          </li>
        ))}
      </ul>
      {captains.map(({ from, to }) => (
        <p key={from.id} className="transfers__trade-captain">
          <CaptainMark size="state" unread />
          {CAPTAIN_MARK.name}
          <PlayerName team={from.team} id={from.id} name={from.name} {...TRADED} />
          <span role="img" aria-label={WORDS.for}>
            →
          </span>
          <PlayerName team={to.team} id={to.id} name={to.name} {...TRADED} />
        </p>
      ))}
      <dl className="transfers__sums">
        <div>
          <dt>{WORDS.cost}</dt>
          <dd className={cx("num", hit > 0 && "transfers__sums-hit")}>
            {hit > 0 && <WarningTriangle className="transfers__sums-sign" />}
            {hit > 0 ? hitPts(hit) : WORDS.free}
          </dd>
          {(hit > 0 || buff !== undefined) && <dd className="transfers__sums-note">{hit > 0 ? extraTransfers(extra) : buff}</dd>}
        </div>
        <div>
          <dt>{WORDS.freeTransfers}</dt>
          <dd className="num">{free === null ? WORDS.unlimited : free.from === free.to ? free.to : fromTo(free.from, free.to)}</dd>
        </div>
        <div>
          <dt>{WORDS.bank}</dt>
          <dd className="num">{noBudget ? WORDS.noLimit : formatWon(bankTo)}</dd>
          {!noBudget && <dd className="transfers__sums-note">{was(formatWon(bankFrom))}</dd>}
        </div>
      </dl>
      <SheetKeys wide onBack={onBack}>
        <MainAction sends wide disabledReason={sending ? "" : undefined} onClick={onConfirm}>
          {confirmThese(transfers.length)}
        </MainAction>
      </SheetKeys>
    </Modal>
  );
}
