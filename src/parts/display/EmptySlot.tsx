import type { MouseEvent, ReactNode } from "react";
import { OutlinedKey } from "../controls/OutlinedKey";
import { QuietKey, QuietMark } from "../controls/QuietKey";
import { cx } from "../util/cx";
import { selectable } from "../util/selectable";
import { emptySaid } from "../words";
import "./StarterSlot.css";
import "./EmptySlot.css";
import { PlayerName } from "./PlayerName";

/** Who was sold out of a slot (Transfers), and the two keys his slot has: `↺` puts him back, `+` fills it. */
export interface SoldFrom {
  /** His id, which his cake goes by (`Cake`). */
  id?: string;
  team: string;
  name: string;
  /** `Restore Siwoo`, for a screen reader. */
  backLabel: string;
  onBack: (e: MouseEvent) => void;
  /** `Buy a Top`, for a screen reader. */
  fillLabel: string;
  /** `Selling`, across the foot of the place. */
  tag: string;
  /** `Put back`, on his key. */
  back: string;
}

/**
 * An empty slot (approved/front-door/, What binds 8, 9 and 17): the short starter slot with nobody in it. Its role's
 * icon and role; the place the shirt goes, dashed, with the role's icon large in it; one line of what it takes (`Jungle`,
 * `Any role`); and `+` on a quiet key. It is one key. `inPlay` frames and lifts it, as a tapped slot. With `benchOrder`
 * it is a thin bench row: its order, `+` on the dashed place, its line. On a phone it is a short row: the icon, `+` on
 * the dashed place, its line, and its role over the line only where the two differ (the Flex's).
 *
 * With no `onSelect` it is shut (approved/between-splits/, What binds 3): a thin solid edge, no `+` and nothing to tap.
 *
 * Transfers' (approved/transfers/, What binds 3) is `sold`: the whole slot is dashed, not the place, which is one big
 * `+` over what is happening (`Selling`); who is going stands under it, then the worded key that puts him back.
 */
export function EmptySlot({
  icon,
  role,
  takes,
  benchOrder,
  inPlay = false,
  sold,
  onSelect,
}: {
  /** The role's icon: the Rift's, which a part can't import. None on the bench. */
  icon?: ReactNode;
  /** The place's name: `Jungle`, `Flex`, `Bench 1`. */
  role: string;
  /** What it takes: `Jungle`, or `Any role` for the Flex and the bench. */
  takes: string;
  benchOrder?: number;
  /** The list is showing this slot's role. */
  inPlay?: boolean;
  /** Who was sold out of it: the slot is his until it is filled. */
  sold?: SoldFrom;
  /** Puts the slot in play: a tap on it, or on a sold slot its `+`. None while nobody can pick. */
  onSelect?: () => void;
}) {
  const bench = benchOrder !== undefined;
  /** A sold slot's `+` is a key of its own; an empty one's is the mark alone, the slot being the key. */
  const plus = sold && onSelect && { label: sold.fillLabel, onClick: onSelect };
  return (
    <div
      className={cx(
        "starter-slot starter-slot--short",
        !sold && onSelect && "starter-slot--key",
        !onSelect && "empty-slot--shut",
        "empty-slot",
        bench && "starter-slot--bench",
        !sold && role !== takes && "empty-slot--named",
        inPlay && "starter-slot--tapped",
        sold && "empty-slot--sold",
      )}
      {...(sold || !onSelect ? { role: "group" } : selectable(onSelect, inPlay))}
      aria-label={emptySaid(role, takes)}
    >
      <div className="starter-slot__role">
        {icon !== undefined && <span className="starter-slot__icon">{icon}</span>}
        <span className="starter-slot__role-name">{bench ? <b className="starter-slot__order">{benchOrder}</b> : role}</span>
      </div>
      <span className="empty-slot__place">
        {icon !== undefined && !sold && <span className="empty-slot__icon">{icon}</span>}
        {onSelect && <QuietKey mark="plus" className="empty-slot__plus" {...plus} />}
        {sold && <b className="starter-slot__going">{sold.tag}</b>}
      </span>
      {!sold && <span className="empty-slot__takes">{takes}</span>}
      {sold && (
        <>
          <span className="empty-slot__out">
            <PlayerName team={sold.team} id={sold.id} name={sold.name} />
          </span>
          <OutlinedKey quiet label={sold.backLabel} onClick={sold.onBack} className="empty-slot__back">
            <QuietMark mark="back" /> {sold.back}
          </OutlinedKey>
        </>
      )}
      {onSelect && !sold && <QuietKey mark="plus" size="slot" className="empty-slot__key" />}
    </div>
  );
}
