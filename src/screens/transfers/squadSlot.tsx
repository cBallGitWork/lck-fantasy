// What the squad's row on a desk and its slot on a phone share.

import type { ReactNode } from "react";
import type { PersonRole, SquadSlot } from "../../rift";
import type { SlotHolder } from "./lineup";
import type { Fixture } from "./plan";

/** What the squad's slots share: who holds each, the week's series, who is tapped and bought, and the keys. */
export interface SquadProps {
  holders: Record<SquadSlot, SlotHolder>;
  fixtures: Record<string, Fixture[]>;
  /** The tapped player: his slot is framed, and on a desk his card opens under his row. */
  tapped: string | null;
  /** Bought and not yet confirmed. */
  isNew: (holder: SlotHolder) => boolean;
  onShow: (holder: SlotHolder) => void;
  onSell: (slot: SquadSlot) => void;
  onFill: (slot: SquadSlot) => void;
  onBack: (slot: SquadSlot) => void;
  /** The role an empty slot has to take: none where any player will do. */
  needsOf: (slot: SquadSlot) => PersonRole | undefined;
  /** His card, for a desk's row to open. */
  cardOf: (holder: SlotHolder) => ReactNode;
  /** The slot the list is filling. */
  inPlay: SquadSlot | null;
  /** A `Put back` refused, on its slot. */
  warned: { slot: SquadSlot; text: string } | null;
  /** Who a slot's buy is for. */
  outName: (slot: SquadSlot) => string;
}

/** A slot's own id, so the page can bring it into the window. */
export const slotId = (slot: SquadSlot) => `transfers-${slot}`;
