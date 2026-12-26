// What the squad's row on a desk and its slot on a phone share.

import type { ReactNode } from "react";
import { ROLE_NAME, RoleIcon, type PersonRole, type SquadSlot } from "../../rift";
import type { SlotHolder } from "./lineup";
import type { Fixture } from "./weekAgainst";
import { flexPlays } from "./words";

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
  /** His card, for a desk's row to open. */
  cardOf: (holder: SlotHolder) => ReactNode;
  /** The slot the list is filling. */
  inPlay: SquadSlot | null;
  /** A `Put back` refused, on its slot. */
  warned: { slot: SquadSlot; text: string } | null;
  /** Who a slot's buy is for. */
  outName: (slot: SquadSlot) => string;
}

/** The slot's icon and its name: the Flex its star with the role he plays, a bench place his own role, a starter his. */
export function slotWords(slot: SquadSlot, playing: PersonRole): { icon: ReactNode; role: string } {
  const role = ROLE_NAME[playing];
  return slot === "flex" ? { icon: <RoleIcon role="flex" solid unread />, role: flexPlays(ROLE_NAME.flex, role) } : { icon: <RoleIcon role={playing} solid unread />, role };
}

/** A slot's own id, so the page can bring it into the window. */
export const slotId = (slot: SquadSlot) => `transfers-${slot}`;
