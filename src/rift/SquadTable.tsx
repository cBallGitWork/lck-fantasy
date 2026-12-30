import type { ReactNode } from "react";
import { benchPlays, CARD_WORDS, Crest, cx, emptySaid, firstClick, formatWon, HEADS, OutlinedKey, PlayerName, pointsOrNone, QuietKey, QuietMark, SectionHead, ShirtTile, Warning } from "../parts";
import { RoleIcon } from "./RoleIcon";
import { isBench, type PersonRole, type SquadSlot } from "./roles";
import { slotWords } from "./slotWords";
import { benchName, LIST_WORDS, ROLE_NAME, SORT_WORDS } from "./words";
import "./SquadTable.css";

/** What every row has: its slot, and on the bench its order. */
interface RowSlot {
  slot: SquadSlot;
  benchOrder?: number;
}

/** Where he stands: the slot's icon and its role, a bench player's order before it (`1 · Mid`). */
function Place({ slot, benchOrder, plays }: RowSlot & { plays: PersonRole }) {
  const { icon, role } = slotWords(slot, plays);
  return (
    <span className="squad-table__place">
      {icon}
      <span>{benchOrder === undefined ? role : benchPlays(benchOrder, role)}</span>
    </span>
  );
}

/** A team's week: each series its day, the other side's crest and code. The day is for a reader alone where the squad is narrow. */
const Series = ({ series }: { series: readonly { day: string; opponent: string }[] }) => (
  <span className="squad-table__series">
    {series.map(({ day, opponent }) => (
      <span key={`${day} ${opponent}`} className="squad-table__one-series">
        <span className="squad-table__day">{day}</span>{" "}
        <span aria-hidden="true">
          <Crest team={opponent} size="crestCell" />
        </span>
        <b>{opponent}</b>
      </span>
    ))}
  </span>
);

/** One of the nine: his place, shirt, team and name, price, points and the week's series; then `×`. With `onShow` the row is one key that opens his card, drawn in it as `children`. */
export function HeldRow({
  id,
  slot,
  benchOrder,
  player,
  points,
  series,
  chip,
  shown = false,
  onShow,
  removeLabel,
  onRemove,
  warned,
  children,
}: RowSlot & {
  id?: string;
  /** His `id` is the one his cake goes by (`Cake`), not the row's. */
  player: { id?: string; team: string; name: string; role: PersonRole; priceWon: number };
  /** His season points; none before his first game. */
  points: number | null | undefined;
  series: readonly { day: string; opponent: string }[];
  /** What is happening to him: `Buying for Canyon`. */
  chip?: string;
  /** Tapped: the row is framed. */
  shown?: boolean;
  onShow?: () => void;
  /** `Sell Zeus`, `Remove Zeus`: the `×`, for a reader. */
  removeLabel: string;
  onRemove: () => void;
  warned?: string;
  children?: ReactNode;
}) {
  const { id: who, team, name } = player;
  const cells = (
    <>
      <Place slot={slot} benchOrder={benchOrder} plays={player.role} />
      <ShirtTile team={team} size="row" className="squad-table__shirt" />
      <span className="squad-table__person">
        <PlayerName team={team} id={who} name={name} className="squad-table__name" classes={{ bar: "squad-table__bar", name: "squad-table__nick" }} />
        {chip && <b className="squad-table__chip">{chip}</b>}
      </span>
      <b className="num">{formatWon(player.priceWon)}</b>
      <b className="num">
        {pointsOrNone(points)}
        <span className="squad-table__unit"> {LIST_WORDS.pts}</span>
      </b>
      <Series series={series} />
    </>
  );
  return (
    <li id={id} className={cx("squad-table__row", shown && "squad-table__row--shown")}>
      {onShow ? (
        <button type="button" className="squad-table__cells key-bare" aria-expanded={shown} onClick={onShow}>
          {cells}
        </button>
      ) : (
        <div className="squad-table__cells">{cells}</div>
      )}
      <QuietKey mark="cross" label={removeLabel} onClick={firstClick(onRemove)} />
      {warned && <Warning className="squad-table__warned">{warned}</Warning>}
      {children}
    </li>
  );
}

/** A sold player's row (spec/12; approved/transfers/, What binds 3): dashed, `+` where his shirt was, who is going, `Selling`, and `Put back`. */
export function SoldRow({
  id,
  slot,
  benchOrder,
  player,
  chip,
  inPlay,
  fillLabel,
  onFill,
  back,
  backLabel,
  onBack,
  warned,
}: RowSlot & {
  id?: string;
  /** His `id` is the one his cake goes by (`Cake`), not the row's. */
  player: { id?: string; team: string; name: string; role: PersonRole };
  chip: string;
  /** The list is filling it: framed. */
  inPlay: boolean;
  /** `Buy a Top`, for a reader. */
  fillLabel: string;
  onFill: () => void;
  back: string;
  /** `Put back Siwoo`, for a reader. */
  backLabel: string;
  onBack: () => void;
  warned?: string;
}) {
  return (
    <li id={id} className={cx("squad-table__row squad-table__row--sold", inPlay && "squad-table__row--shown")}>
      <Place slot={slot} benchOrder={benchOrder} plays={player.role} />
      <QuietKey mark="plus" className="squad-table__fill" label={fillLabel} onClick={onFill} />
      <span className="squad-table__person">
        <PlayerName team={player.team} id={player.id} name={player.name} />
        <b className="squad-table__chip">{chip}</b>
      </span>
      <OutlinedKey quiet className="squad-table__back" label={backLabel} onClick={firstClick(onBack)}>
        <QuietMark mark="back" /> {back}
      </OutlinedKey>
      {warned && <Warning className="squad-table__warned">{warned}</Warning>}
    </li>
  );
}

/** A place nobody has yet (approved/front-door/, What binds 8 and 9): its icon and role, `+` on the dashed place his shirt goes, `Any role` where any will do; one key, framed while the list fills it. With no `onSelect` it is shut: a thin solid edge, nothing to tap. */
export function EmptyRow({ slot, benchOrder, inPlay = false, onSelect }: RowSlot & { inPlay?: boolean; onSelect?: () => void }) {
  const role = isBench(slot) ? benchName(benchOrder!) : ROLE_NAME[slot];
  const takes = isBench(slot) || slot === "flex" ? LIST_WORDS.anyRole : role;
  const cells = (
    <>
      <span className="squad-table__place">
        {!isBench(slot) && <RoleIcon role={slot} solid unread />}
        <span>{role}</span>
      </span>
      <span className="squad-table__gap">{onSelect && <QuietMark mark="plus" />}</span>
      {onSelect && takes !== role && <span className="squad-table__takes">{takes}</span>}
    </>
  );
  return (
    <li className={cx("squad-table__row squad-table__row--empty", inPlay && "squad-table__row--shown", !onSelect && "squad-table__row--shut")}>
      {onSelect ? (
        <button type="button" className="squad-table__cells key-bare" aria-pressed={inPlay} aria-label={emptySaid(role, takes)} onClick={onSelect}>
          {cells}
        </button>
      ) : (
        <div className="squad-table__cells" role="group" aria-label={emptySaid(role, role)}>
          {cells}
        </div>
      )}
    </li>
  );
}

/**
 * The squad on a desk where a player list stands beside it, Transfers' and the front door's (approved/transfers/, What
 * binds 1 to 4; approved/front-door/, 6 to 9; Craig, 26 and 28 Dec 2026): the lineup's name on a band with the columns'
 * heads, then a row a player in the player list's own order, price, points and the week, so the two compare; the bench
 * the same under its strip. Its children are the seven rows, then the bench's two. `bare`: no heads, with nobody in it.
 */
export function SquadTable({ title, after, bare = false, className, children: [starters, bench] }: { title: string; after?: ReactNode; bare?: boolean; className?: string; children: [starters: ReactNode, bench: ReactNode] }) {
  return (
    <section className={cx("squad-table", className)} aria-label={title}>
      <SectionHead band className="squad-table__title">
        {title}
        {!bare && (
          <span className="squad-table__heads" aria-hidden="true">
            <span>{HEADS.price}</span>
            <span>{SORT_WORDS.points}</span>
            <span>{CARD_WORDS.fixtures}</span>
          </span>
        )}
        {after}
      </SectionHead>
      <ul className="squad-table__list">{starters}</ul>
      <h3 className="squad-table__bench">{HEADS.bench}</h3>
      <ul className="squad-table__list">{bench}</ul>
    </section>
  );
}
