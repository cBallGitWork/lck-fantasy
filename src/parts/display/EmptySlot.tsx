import type { ReactNode } from "react";
import { QuietKey } from "../controls/QuietKey";
import { cx } from "../util/cx";
import { selectable } from "../util/selectable";
import { emptySaid } from "../words";
import "./StarterSlot.css";
import "./EmptySlot.css";

/**
 * An empty slot (approved/front-door/, What binds 8, 9 and 17): the short starter slot with nobody in it. Its role's
 * icon and role; the place the shirt goes, dashed, with the role's icon large in it; one line of what it takes (`Jungle`,
 * `Any role`); and `+` on a quiet key. It is one key. `inPlay` frames and lifts it, as a tapped slot. With `benchOrder`
 * it is a thin bench row: its order, `+` on the dashed place, its line. On a phone it is a short row: the icon, `+` on
 * the dashed place, its line, and its role over the line only where the two differ (the Flex's).
 */
export function EmptySlot({
  icon,
  role,
  takes,
  benchOrder,
  inPlay = false,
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
  onSelect: () => void;
}) {
  const bench = benchOrder !== undefined;
  return (
    <div
      className={cx("starter-slot starter-slot--short starter-slot--key empty-slot", bench && "starter-slot--bench", role !== takes && "empty-slot--named", inPlay && "starter-slot--tapped")}
      {...selectable(onSelect, inPlay)}
      aria-label={emptySaid(role, takes)}
    >
      <div className="starter-slot__role">
        {icon !== undefined && <span className="starter-slot__icon">{icon}</span>}
        <span className="starter-slot__role-name">{bench ? <b className="starter-slot__order">{benchOrder}</b> : role}</span>
      </div>
      <span className="empty-slot__place">
        {icon !== undefined && <span className="empty-slot__icon">{icon}</span>}
        <QuietKey mark="plus" className="empty-slot__plus" />
      </span>
      <span className="empty-slot__takes">{takes}</span>
      <QuietKey mark="plus" size="slot" className="empty-slot__key" />
    </div>
  );
}
