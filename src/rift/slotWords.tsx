import type { ReactNode } from "react";
import { DOT } from "../parts";
import { RoleIcon } from "./RoleIcon";
import type { PersonRole, SquadSlot } from "./roles";
import { ROLE_NAME } from "./words";

/** The slot's icon and its name: the Flex its star with the role he plays (`Flex · Top`), a bench place his own role, a starter his. */
export function slotWords(slot: SquadSlot, playing: PersonRole): { icon: ReactNode; role: string } {
  const role = ROLE_NAME[playing];
  return slot === "flex" ? { icon: <RoleIcon role="flex" solid unread />, role: `${ROLE_NAME.flex}${DOT}${role}` } : { icon: <RoleIcon role={playing} solid unread />, role };
}
