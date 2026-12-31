import { cx } from "../parts";
import { RoleIcon } from "./RoleIcon";
import { PERSON_ROLES, type PersonRole } from "./roles";
import { LIST_WORDS, ROLE_NAME } from "./words";
import "./RoleStrip.css";

const CELLS: { role: PersonRole | null; name: string }[] = [{ role: null, name: LIST_WORDS.allRoles }, ...PERSON_ROLES.map((role) => ({ role, name: ROLE_NAME[role] }))];

/**
 * The role filter over a list of players (approved/transfers/, What binds 10; approved/front-door/, What binds 10 and 17):
 * All roles, the five roles, then Coach, so coaches can be browsed too (Craig, 18 Nov 2026). Words on one filled strip, the
 * chosen one over an ink rule; on a phone an icon stands over each role's name. `null` is All roles;
 * `coach` is off where coaches have a tab of their own (Stats).
 */
export function RoleStrip({ chosen, onChoose, className, coach = true }: { chosen: PersonRole | null; onChoose: (role: PersonRole | null) => void; className?: string; coach?: boolean }) {
  return (
    <div className={cx("role-strip", !coach && "role-strip--players", className)} role="group" aria-label={LIST_WORDS.role}>
      {CELLS.filter(({ role }) => coach || role !== "coach").map(({ role, name }) => (
        <button key={name} type="button" className={cx("role-strip__cell", chosen === role && "role-strip__cell--on")} aria-pressed={chosen === role} onClick={() => onChoose(role)}>
          {role !== null && <RoleIcon role={role} solid unread />}
          {name}
        </button>
      ))}
    </div>
  );
}
