import type { ReactNode } from "react";
import { usePhone } from "../../parts";
import type { WeeksAhead } from "../../rift";
import { PhoneSquad } from "./PhoneSquad";
import { SquadList } from "./SquadList";
import type { SquadProps } from "./squadSlot";

/** The squad: a list on a desk, so its figures compare down their columns (Craig, 26 Dec 2026), and on a phone the rows every page's lineup has there. */
export function Squad(props: SquadProps & { title: string; week: string; ahead?: WeeksAhead; tool?: ReactNode; after?: ReactNode }) {
  return usePhone() ? <PhoneSquad {...props} /> : <SquadList {...props} />;
}
