import type { ReactNode } from "react";
import { benchPlays, CaptainState, cx, DOT, emptySaid, firstClick, formatWon, GoLink, HEADS, Hint, HINTS, NewsStrip, Opponents, OutlinedKey, PlayerName, pointsOrNone, QuietKey, QuietMark, SectionHead, ShirtTile, SwapMark, Warning, Yours, type OpponentSeries, type PlayerNews, type SlotState } from "../parts";
import type { Go } from "../paths";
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
      {slot === "flex" ? (
        <span>
          <Hint onKey line={HINTS.flex}>
            {ROLE_NAME.flex}
          </Hint>
          {DOT}
          {ROLE_NAME[plays]}
        </span>
      ) : (
        <span>{benchOrder === undefined ? role : benchPlays(benchOrder, role)}</span>
      )}
    </span>
  );
}

/** Who he is, the same at the head of every row: his place, his shirt, his team and name, and what is said beside it. */
const Who = ({ slot, benchOrder, player, aside, chip }: RowSlot & { player: { id?: string; team: string; name: string; role: PersonRole }; aside?: ReactNode; chip?: string }) => (
  <>
    <Place slot={slot} benchOrder={benchOrder} plays={player.role} />
    <ShirtTile team={player.team} size="row" className="squad-table__shirt" />
    <span className="squad-table__person">
      <span className="squad-table__said">
        <PlayerName team={player.team} id={player.id} name={player.name} className="squad-table__name" classes={{ bar: "squad-table__bar", name: "squad-table__nick" }} />
        {aside}
      </span>
      {chip && <b className="squad-table__chip">{chip}</b>}
    </span>
  </>
);

/**
 * One of the nine on Pick Team and Points, the whole row one key: who he is, his week, each series with its day and once
 * played its score, then the page's `end`, his price or his points. `state` frames him, frames him with the swap mark, or lowers him a step.
 */
export function WeekRow({ slot, benchOrder, player, aside, series, note, price, points, end, state, open, onTap, go }: RowSlot & {
  /** His `id` is the one his cake goes by (`Cake`). */
  player: { id?: string; team: string; name: string; role: PersonRole };
  /** Beside his name: the Captain's C, his news. */
  aside?: ReactNode;
  series: readonly OpponentSeries[];
  /** In his week's place: `Didn't play`. */
  note?: string;
  /** Pick Team's two figures, Transfers' own columns. */
  price?: string;
  points?: string;
  /** Points' one: the week's total. */
  end?: ReactNode;
  state?: SlotState;
  /** Points': whether a tap has opened his week, said in place of pressed, as a desk shows the Captain's before any tap. */
  open?: boolean;
  /** What a tap does here, or `go`, the page it opens. */
  onTap?: () => void;
  go?: Go;
}) {
  const cells = (
    <>
      <Who slot={slot} benchOrder={benchOrder} player={player} aside={aside} />
      {note !== undefined ? <span className="squad-table__note">{note}</span> : <Opponents series={series} className="squad-table__week" />}
      {price !== undefined && <b className="squad-table__figure num">{price}</b>}
      {points !== undefined && <b className="squad-table__figure num">{points}</b>}
      {end !== undefined && <span className="squad-table__end num">{end}</span>}
      <span className="squad-table__swap">{state === "swap" && <SwapMark />}</span>
    </>
  );
  return (
    <li className={cx("squad-table__row squad-table__row--week", state === "tapped" && "squad-table__row--shown", state === "swap" && "squad-table__row--swap", state === "lowered" && "squad-table__row--lowered")}>
      {go ? (
        <GoLink go={go} className="squad-table__cells squad-table__cells--link">
          {cells}
        </GoLink>
      ) : (
        <button type="button" className="squad-table__cells key-bare" aria-pressed={open === undefined ? state === "tapped" : undefined} aria-expanded={open} onClick={onTap}>
          {cells}
        </button>
      )}
    </li>
  );
}

/** One of a team's roster (Schedule, approved/lck-hub/, What binds 6): the lineup's own row with his price alone, the whole
 *  row the link to his card. `mine` is one of your nine. */
export const RosterRow = ({
  slot,
  player,
  price,
  mine = false,
  go,
}: {
  slot: PersonRole;
  player: { id?: string; team: string; name: string; role: PersonRole };
  price: string;
  mine?: boolean;
  go: Go;
}) => (
  <li className={cx("squad-table__row squad-table__row--week", mine && "squad-table__row--mine")}>
    <GoLink go={go} className="squad-table__cells squad-table__cells--link">
      <Who slot={slot} player={player} />
      <b className="num">{price}</b>
      {mine && <Yours />}
    </GoLink>
  </li>
);

/** The roster's rows under their heads, on the strip. */
export const RosterTable = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="squad-table squad-table--roster">
    <div className="squad-table__strip" aria-hidden="true">
      <span>{HEADS.player}</span>
      <span>{HEADS.price}</span>
    </div>
    <ul className="squad-table__list" aria-label={label}>
      {children}
    </ul>
  </div>
);

/** One of the nine: his place, shirt, team and name, price, points and the week's series; then `×`. With `onShow` the row is one key that opens his card, drawn in it as `children`. */
export function HeldRow({
  id,
  slot,
  benchOrder,
  player,
  points,
  captain = false,
  news,
  series,
  rated,
  chip,
  shown = false,
  fresh = false,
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
  /** Save team would make him Captain (the front door): the C and the word after his name. */
  captain?: boolean;
  series: readonly OpponentSeries[];
  /** Beside his name, or under it where the column is narrow. */
  news?: PlayerNews;
  /** The next weeks in its place, each opponent with how hard he is. */
  rated?: ReactNode;
  /** What is happening to him: `Buying for Canyon`. */
  chip?: string;
  /** Tapped: the row is framed. */
  shown?: boolean;
  /** Just bought and not confirmed: the whole row stands on ink. */
  fresh?: boolean;
  onShow?: () => void;
  /** `Sell Zeus`, `Remove Zeus`: the `×`, for a reader. */
  removeLabel: string;
  onRemove: () => void;
  warned?: string;
  children?: ReactNode;
}) {
  const cells = (
    <>
      <Who slot={slot} benchOrder={benchOrder} player={player} aside={<>{captain && <CaptainState className="squad-table__captain" />}{news && <NewsStrip news={news} className="squad-table__news" />}</>} chip={chip} />
      {rated ?? <Opponents series={series} className="squad-table__week" />}
      <b className="num">{formatWon(player.priceWon)}</b>
      <b className="num">
        <span className="squad-table__unit">{SORT_WORDS.points} </span>
        {pointsOrNone(points)}
      </b>
    </>
  );
  return (
    <li id={id} className={cx("squad-table__row", shown && "squad-table__row--shown", fresh && "squad-table__row--fresh on-frame")}>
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
 * `priceHead`: what the price is, where it isn't his own: Transfers' is what he sells for.
 */
export function SquadTable({ title, after, bare = false, ends, weeks = [], priceHead = HEADS.price, className, children: [starters, bench] }: { title: string; after?: ReactNode; bare?: boolean; ends?: "price" | "points"; weeks?: readonly string[]; priceHead?: string; className?: string; children: [starters: ReactNode, bench: ReactNode] }) {
  const ahead = weeks.length > 1;
  return (
    <section className={cx("squad-table", ends && `squad-table--week squad-table--${ends}`, ahead && "squad-table--ahead", weeks.length === 2 && "squad-table--two", className)} aria-label={title}>
      <SectionHead band className="squad-table__title">
        {title}
        {!bare && (
          <span className="squad-table__heads" aria-hidden={!ahead}>
            {weeks.map((week) => (
              <span key={week} className="squad-table__head-week">
                {ahead ? <Hint line={HINTS.difficulty}>{week}</Hint> : week}
              </span>
            ))}
            <span>{priceHead}</span>
            <span>{SORT_WORDS.points}</span>
          </span>
        )}
        {after}
      </SectionHead>
      <ul className="squad-table__list">{starters}</ul>
      <h3 className="squad-table__bench display-face">{HEADS.bench}</h3>
      <ul className="squad-table__list">{bench}</ul>
    </section>
  );
}
