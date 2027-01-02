import type { CSSProperties } from "react";
import { AutoSubMark, CaptainMark, cx, Hint, HINTS, LiveMark, pointsOf, pointsOrNone, ShirtTile, SwapMark, usePhone, WarningTriangle, type PlayerNews, type SlotState } from "../parts";
import { RiftMap } from "./RiftMap";
import { ofPlayfield } from "./riftPlan";
import { RoleIcon } from "./RoleIcon";
import type { SlotKey } from "./roles";
import { RIFT_SLOTS, WEEK_PHONE_SLOTS } from "./slots";
import { ROLE_NAME, WORDS } from "./words";
import "./WeekRift.css";

/** Opponents longer than this, as `v MKOI, SHFT, G2`, are a step smaller on a phone's tile. */
const LONG_AGAINST = 14;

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
  /** In place of both once the week is over and he had no game: `Didn't play`. */
  out?: string;
  autoSub?: boolean;
  /** Pick Team's own, before the week is played. */
  plan?: PlannedStarter;
}

/** A starter of a week still to play: his opponents, on the foot where the points will be; his news across his shirt; the role he plays in the Flex; where he stands after a tap. */
export interface PlannedStarter {
  against: string;
  news?: PlayerNews;
  plays?: SlotKey;
  state?: SlotState;
}

/** The slots a phone's Rift names: nothing about where they stand says what they are. */
const NAMED_ON_PHONE: readonly SlotKey[] = ["flex", "coach"];

/** His news on his tile: the triangle, the flag, and under it the day it holds for. */
function TileNews({ news }: { news: PlayerNews }) {
  return (
    <span className="week-rift__news on-plate">
      <WarningTriangle />
      <span>
        {news.flag} <span className="week-rift__news-note">{news.note}</span>
      </span>
    </span>
  );
}

/** What stands in a tile. `tapped` is a page's whose tiles are keys: its figure alone over his week's opponents, and on a phone Flex's and Coach's icons in place of their names. */
function TileBody({ starter, phone, tapped }: { starter: WeekStarter; phone: boolean; tapped: boolean }) {
  const { slot, team, name, points, captain, captainLine, live, next, against, out, autoSub, plan } = starter;
  const named = NAMED_ON_PHONE.includes(slot);
  const plays = plan?.plays;
  return (
    <>
      {phone ? (
        <span className={named ? "week-rift__named" : "unseen"}>
          {named && tapped ? (
            <>
              <RoleIcon role={slot} solid unread className="week-rift__named-icon" />
              {plays && <RoleIcon role={plays} solid unread className="week-rift__named-icon" />}
              <span className="unseen">
                {ROLE_NAME[slot]}
                {plays && ` · ${ROLE_NAME[plays]}`}
              </span>
            </>
          ) : (
            ROLE_NAME[slot]
          )}
        </span>
      ) : (
        <span className="week-rift__role on-plate">
          {tapped && slot === "flex" ? (
            <Hint onKey line={HINTS.flex} className="week-rift__role-hint">
              <RoleIcon role={slot} solid unread className="week-rift__icon" />
              <span className="unseen">{ROLE_NAME[slot]}</span>
            </Hint>
          ) : (
            <>
              <RoleIcon role={slot} solid unread className="week-rift__icon" />
              <span className="unseen">{ROLE_NAME[slot]}</span>
            </>
          )}
          {plays && <RoleIcon role={plays} solid className="week-rift__icon" />}
          {autoSub && <AutoSubMark />}
        </span>
      )}
      <ShirtTile team={team} size="week" lowered={plan?.state === "lowered"}>
        {captain &&
          (captainLine ? (
            <Hint onKey line={captainLine} className="week-rift__captain">
              <CaptainMark size="state" />
            </Hint>
          ) : (
            <CaptainMark size="state" className="week-rift__captain" />
          ))}
        {phone && autoSub && <AutoSubMark className="week-rift__captain" />}
        {plan?.news && <TileNews news={plan.news} />}
      </ShirtTile>
      <span className="week-rift__name on-plate">
        <span className="week-rift__team">{team}</span> <b>{name}</b>
      </span>
      {plan ? (
        <span className={cx("week-rift__points week-rift__points--plan", plan.against.length > LONG_AGAINST && "week-rift__points--long")}>{plan.against}</span>
      ) : tapped && out !== undefined ? (
        <span className="week-rift__points week-rift__points--foot week-rift__points--out">{out}</span>
      ) : tapped ? (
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
  const [x, y] = RIFT_SLOTS[slot];
  return { left: ofPlayfield(x), top: ofPlayfield(y) };
};

/** A tile's class: framed where he is tapped, and on Pick Team framed where the tapped player can swap with him, lowered where he can't. */
const tileClass = (slot: SlotKey, chosen: boolean, plan?: PlannedStarter) =>
  cx(
    "week-rift__tile",
    plan && `week-rift__tile--plan week-rift__tile--${slot}`,
    (chosen || plan?.state === "swap") && "week-rift__tile--tapped",
    plan?.state === "lowered" && "week-rift__tile--lowered",
  );

/**
 * A week on the Rift (docs/design/approved/landing/, What binds 4): the map cut to its playfield, each starter's
 * shirt with his role's icon on its corner, team and name, and points. A phone's tile is the shirt on a faint panel, only Flex and Coach named.
 * With `onTap` each tile is a key: `tapped`, by its slot, is framed. On Points (approved/points/, What binds 18 to 22)
 * nobody is lowered; on Pick Team, each starter with his `plan` (approved/pick-team/, What binds 21 to 24), those the
 * tapped player can swap with are framed with the swap mark and the rest lowered a step.
 */
export function WeekRift({ starters, label, tapped, onTap }: { starters: readonly WeekStarter[]; label: string; tapped?: SlotKey; onTap?: (slot: SlotKey) => void }) {
  const phone = usePhone();
  return (
    <div className="week-rift">
      <RiftMap cut />
      <ul className="week-rift__starters" aria-label={label}>
        {starters.map((starter) => {
          const { slot, plan } = starter;
          const chosen = slot === tapped;
          const body = <TileBody starter={starter} phone={phone} tapped={onTap !== undefined} />;
          return (
            <li key={slot} className={tileClass(slot, chosen, plan)} style={placeOf(slot, phone)}>
              {onTap ? (
                <button type="button" className="week-rift__key key-bare" aria-pressed={chosen} onClick={() => onTap(slot)}>
                  {body}
                  {plan?.state === "swap" && <SwapMark className="week-rift__swap" />}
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
