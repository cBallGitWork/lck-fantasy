import type { ComponentProps } from "react";
import { BenchRow } from "../parts";
import { RoleIcon } from "./RoleIcon";
import type { PersonRole } from "./roles";
import { ROLE_NAME } from "./words";

/** A bench player's row beside the Rift, or under it in a narrow window, on Points and Pick Team: the parts' `BenchRow`, a key, with his role's icon and name. */
export const RiftBenchRow = ({ role, onTap, ...row }: Omit<ComponentProps<typeof BenchRow>, "icon" | "role" | "beside" | "go" | "onTap"> & { role: PersonRole; onTap: () => void }) => (
  <BenchRow {...row} icon={<RoleIcon role={role} solid unread />} role={ROLE_NAME[role]} onTap={onTap} />
);
