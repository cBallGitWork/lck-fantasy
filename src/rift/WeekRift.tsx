import type { CSSProperties } from "react";
import { AutoSubMark, CaptainMark, cx, Hint, HINTS, LiveMark, pointsOf, pointsOrNone, ShirtTile, usePhone } from "../parts";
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
  /** None before he has played. */
  points?: number;
  captain?: boolean;
  /** The C's hover: what it does to his points. */
  captainLine?: string;
  /** Points' own, on a page where a tile is tapped: his series is live; the series he still has to play (`, v GEN`); all his week's opponents; he came on as an auto-sub. */
  live?: boolean;
  next?: string;
  against?: string;
  autoSub?: boolean;
}

/** The slots a phone's Rift names: nothing about where they stand says what they are. */
const NAMED_ON_PHONE: readonly SlotKey[] = ["flex", "coach"];

/** What stands in a tile. `tapped` is Points': its figure alone over his week's opponents, and on a phone Flex's and Coach's icons in place of their names. */
function TileBody({ starter, phone, tapped }: { starter: WeekStarter; phone: boolean; tapped: boolean }) {
  const { slot, team, name, points, captain, captainLine, live, next, against, autoSub } = starter;
  const named = NAMED_ON_PHONE.includes(slot);
  return (
    <>
      {phone ? (
        <span className={named ? "week-rift__named" : "unseen"}>
          {named && tapped ? (
            <>
              <RoleIcon role={slot} solid unread className="week-rift__named-icon" />
              <span className="unseen">{ROLE_NAME[slot]}</span>
            </>
          ) : (
            ROLE_NAME[slot]
          )}
        </span>
      ) : (
        <span className="week-rift__role">
          <RoleIcon role={slot} solid unread className="week-rift__icon" />
          {tapped && slot === "flex" ? (
            <Hint onKey line={HINTS.flex}>
              {ROLE_NAME[slot]}
            </Hint>
          ) : (
            ROLE_NAME[slot]
          )}
          {autoSub && <AutoSubMark className="week-rift__sub" />}
        </span>
      )}
      <ShirtTile team={team} size="week">
        {captain &&
          (captainLine ? (
            <Hint onKey line={captainLine} className="week-rift__captain">
              <CaptainMark size="state" />
            </Hint>
          ) : (
            <CaptainMark size="state" className="week-rift__captain" />
          ))}
        {phone && autoSub && <AutoSubMark className="week-rift__captain" />}
      </ShirtTile>
      <span className="week-rift__name">
        <span className="week-rift__team">{team}</span> <b>{name}</b>
      </span>
      {tapped ? (
        <span className={cx("week-rift__points week-rift__points--foot", live && "week-rift__points--live")}>
          <span className="week-rift__sum">
            <b className="num">{pointsOrNone(points)}</b>
            {next && !phone && <span className="week-rift__next">{next}</span>}
            {live && (
              <>
                {" "}
                <LiveMark bare />
              </>
            )}
          </span>{" "}
          {!phone && <span className="week-rift__against">{against}</span>}
        </span>
      ) : (
        <span className="week-rift__points">
          <b className="num">{pointsOf(points ?? 0)}</b> {WORDS.pts}
        </span>
      )}
    </>
  );
}

const placeOf = (slot: SlotKey, phone: boolean): CSSProperties => {
  if (phone) return WEEK_PHONE_SLOTS[slot];
  const [x, y] = RIFT_SLOTS[slot].desk;
  return { left: ofPlayfield(x), top: ofPlayfield(y) };
};

/**
 * A played week on the Rift (docs/design/approved/landing/, What binds 4): the map cut to its playfield, each starter's
 * role, shirt, team and name, and points. A phone's tile is the shirt on a faint panel, only Flex and Coach named.
 * With `onTap` each tile is a key, Points' (approved/points/, What binds 18 to 22): `tapped`, by name, is framed and nobody is lowered.
 */
export function WeekRift({ starters, label, tapped, onTap }: { starters: readonly WeekStarter[]; label: string; tapped?: string; onTap?: (name: string) => void }) {
  const phone = usePhone();
  return (
    <div className="week-rift">
      <RiftMap cut />
      <ul className="week-rift__starters" aria-label={label}>
        {starters.map((starter) => {
          const { slot, name } = starter;
          const chosen = name === tapped;
          const body = <TileBody starter={starter} phone={phone} tapped={onTap !== undefined} />;
          return (
            <li key={slot} className={cx("week-rift__tile", chosen && "week-rift__tile--tapped")} style={placeOf(slot, phone)}>
              {onTap ? (
                <button type="button" className="week-rift__key key-bare" aria-pressed={chosen} onClick={() => onTap(name)}>
                  {body}
                </button>
              ) : (
                body
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
