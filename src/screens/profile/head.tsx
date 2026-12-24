import type { CSSProperties } from "react";
import { REGION_KEY } from "../../../shared/region";
import { Backdrop, BuffIcon, FinalTag, Flag, GoLink, MainAction, OutlinedKey, OverallLine, pointsOf, RegionBadge, weekName, WeekStep } from "../../parts";
import { managerWeekGo } from "../../paths";
import { buffEffect, type FollowState, type PointsWeek, type ProfileManager } from "./fixtures";
import { FOLLOW_LABEL, WORDS } from "./words";

/** A letter of the display face at its heaviest, as a share of its size: the team's name is sized from it. */
const NAME_LETTER = 0.72;

/**
 * The team's name, as large as fits its line and never cut (What binds 2): the head's size, or the size at which its
 * letters fill the line beside the badge, whichever is smaller. It wraps before it would run out of the page.
 */
const nameSize = (team: string): CSSProperties => ({
  fontSize: `max(var(--size-lead), min(var(--size-title), calc((100cqi - var(--m-home-badge) - var(--s-4)) / ${(team.length * NAME_LETTER).toFixed(2)})))`,
});

/**
 * Follow (What binds 4, Controls): the page's one filled key while you don't follow; outlined once it reads Requested
 * or Following. Absent on your own profile.
 */
export function FollowKey({ follow, onFollow }: { follow: FollowState; onFollow: () => void }) {
  if (follow === "self") return null;
  return follow === "follow" ? (
    <MainAction wide onClick={onFollow}>
      {FOLLOW_LABEL[follow]}
    </MainAction>
  ) : (
    <OutlinedKey onClick={onFollow}>{FOLLOW_LABEL[follow]}</OutlinedKey>
  );
}

/** What the week's keys step to: a week the profile has, or nothing. */
export interface WeekSteps {
  onWeek: (week: number) => void;
  hasPrev: boolean;
  hasNext: boolean;
}

/**
 * The head's right side, Points' (What binds 3): the week between its two keys with the buff played in it; the week's
 * total, bare, on the region's backdrop with `Final` under it, Average at its left and Highest › at its right.
 */
function WeekFigures({ week, onWeek, hasPrev, hasNext }: { week: PointsWeek } & WeekSteps) {
  const effect = week.buff && buffEffect(week.buff);
  return (
    <>
      <WeekStep className="profile__week" prev={hasPrev ? () => onWeek(week.week - 1) : undefined} next={hasNext ? () => onWeek(week.week + 1) : undefined}>
        <h2 className="profile__week-name">{weekName(week.week)}</h2>
        {week.buff && (
          <span className="profile__buff">
            {effect && (
              <span className="profile__buff-box">
                <BuffIcon effect={effect} className="profile__buff-icon" />
              </span>
            )}
            {week.buff}
          </span>
        )}
      </WeekStep>
      <div className="profile__status">
        <Backdrop className="profile__backdrop" />
        <p className="profile__status-side">
          {week.average !== undefined && (
            <>
              <span>{WORDS.average}</span> <b className="num">{week.average}</b>
            </>
          )}
        </p>
        <p className="profile__total">
          <b className="num">{pointsOf(week.points)}</b>
          <FinalTag final={week.final} />
        </p>
        {week.highest !== undefined && week.highestBy ? (
          <GoLink className="profile__status-side" go={managerWeekGo(week.highestBy, week.week)}>
            <span className="link-go">{WORDS.highest} ›</span> <b className="num">{week.highest}</b>
          </GoLink>
        ) : (
          <p className="profile__status-side" />
        )}
      </div>
    </>
  );
}

/**
 * The profile's head (What binds 2 to 4, 14 and 15). Left: the region's badge and the team's name on one line, the
 * person's name under it with their flag (spec/16), then Overall as one line. Right: the week's figures, then Follow.
 * On a phone it reads down: whose page, the week, the total, Overall; Follow leaves for the foot bar.
 */
export function ProfileHead({ manager, week, follow, onFollow, ...steps }: { manager: ProfileManager; week: PointsWeek; follow: FollowState; onFollow: () => void } & WeekSteps) {
  return (
    <header className="profile__head">
      <div className="profile__who">
        <div className="profile__title">
          <h1 className="profile__team" style={nameSize(manager.team)}>
            <RegionBadge region={REGION_KEY} />
            <span>{manager.team}</span>
          </h1>
          <p className="profile__manager">
            <Flag country={manager.country} className="profile__flag" />
            {manager.name}
          </p>
        </div>
        <OverallLine standing={manager.overall} className="profile__overall" />
      </div>
      <div className="profile__figures">
        <WeekFigures week={week} {...steps} />
        <div className="profile__follow">
          <FollowKey follow={follow} onFollow={onFollow} />
        </div>
      </div>
    </header>
  );
}
