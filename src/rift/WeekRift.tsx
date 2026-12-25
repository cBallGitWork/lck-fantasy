import type { CSSProperties } from "react";
import { CaptainMark, pointsOf, ShirtTile, usePhone } from "../parts";
import { RiftMap } from "./RiftMap";
import { ofPlayfield } from "./riftPlan";
import { RoleIcon } from "./RoleIcon";
import type { SlotKey } from "./roles";
import { RIFT_SLOTS, WEEK_PHONE_SLOTS } from "./slots";
import { ROLE_NAME, WORDS } from "./words";
import "./WeekRift.css";

/** A starter of a played week, his points the Captain's own where he is it. */
export interface WeekStarter {
  slot: SlotKey;
  team: string;
  name: string;
  points: number;
  captain?: boolean;
}

/** The slots a phone's Rift names: nothing about where they stand says what they are. */
const NAMED_ON_PHONE: readonly SlotKey[] = ["flex", "coach"];

const placeOf = (slot: SlotKey, phone: boolean): CSSProperties => {
  if (phone) return WEEK_PHONE_SLOTS[slot];
  const [x, y] = RIFT_SLOTS[slot].desk;
  return { left: ofPlayfield(x), top: ofPlayfield(y) };
};

/**
 * A played week on the Rift (docs/design/approved/landing/, What binds 4): the map cut to its playfield, each starter's
 * role, shirt, team and name, and points. A phone's tile is the shirt on a faint panel, only Flex and Coach named.
 */
export function WeekRift({ starters, label }: { starters: readonly WeekStarter[]; label: string }) {
  const phone = usePhone();
  return (
    <div className="week-rift">
      <RiftMap cut />
      <ul className="week-rift__starters" aria-label={label}>
        {starters.map(({ slot, team, name, points, captain }) => (
          <li key={slot} className="week-rift__tile" style={placeOf(slot, phone)}>
            {phone ? (
              <span className={NAMED_ON_PHONE.includes(slot) ? "week-rift__named" : "unseen"}>{ROLE_NAME[slot]}</span>
            ) : (
              <span className="week-rift__role">
                <RoleIcon role={slot} solid unread className="week-rift__icon" />
                {ROLE_NAME[slot]}
              </span>
            )}
            <ShirtTile team={team} size="week">
              {captain && <CaptainMark size="state" className="week-rift__captain" />}
            </ShirtTile>
            <span className="week-rift__name">
              <span className="week-rift__team">{team}</span> <b>{name}</b>
            </span>
            <span className="week-rift__points">
              <b className="num">{pointsOf(points)}</b> {WORDS.pts}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
