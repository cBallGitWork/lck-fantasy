import type { CSSProperties } from "react";
import { REGION_KEY } from "../../../shared/region";
import { Backdrop, BuffIcon, Crest, FinalTag, Flag, GoLink, GoWord, MainAction, OutlinedKey, OverallLine, pointsOrNone, RegionBadge, weekOfSeason, WeekStep } from "../../parts";
import { managerWeekGo } from "../../paths";
import { buffEffect } from "./buffs";
import type { FollowState, PointsWeek, ProfileManager } from "./fixtures";
import type { RegionHalf } from "./regions";
import "./regions.css";
import { FOLLOW_LABEL, ROW_ARROW, WORDS } from "./words";

/**
 * The team's name, as large as fits its line and never cut (What binds 2): the head's size, or the size at which its
 * letters fill the box beside the badge and the flag (the theme's share of a size that a display letter is wide), whichever is
 * smaller, and never under a row's. It wraps before it would run out of the page.
 */
const nameSize = (team: string): CSSProperties => ({
  fontSize: `max(var(--size-lead), min(var(--size-title), calc(100cqi / (${Math.max(team.length, 1)} * var(--share-display-letter)))))`,
});

/**
 * Follow (What binds 4, Controls): the page's one filled key while you don't follow; outlined once it reads Requested
 * or Following. Absent on your own profile.
 */
export function FollowKey({ follow, onFollow }: { follow: FollowState; onFollow: () => void }) {
  if (follow === "self") return null;
  return follow === "follow" ? (
    <MainAction wide tall sends onClick={onFollow}>
      {FOLLOW_LABEL[follow]}
    </MainAction>
  ) : (
    <OutlinedKey sends onClick={onFollow}>{FOLLOW_LABEL[follow]}</OutlinedKey>
  );
}

/**
 * A two-region manager's halves, in place of the one Overall line (spec/16; approved/regions/profile-top.html): each
 * region's name, its favourite team's crest and team, and its Overall. They are the top's tabs: the region shown is
 * underlined, the other quiet with `›`, and opens the manager's page in that region, its look and address.
 */
function RegionHalves({ halves }: { halves: readonly RegionHalf[] }) {
  return (
    <nav className="profile__regions" aria-label={WORDS.regions}>
      {halves.map((half) => {
        const body = (
          <>
            <span className="profile__region-name">
              {half.name}
              {half.href && <span aria-hidden="true"> {ROW_ARROW}</span>}
            </span>
            <span className="profile__region-team">
              <Crest team={half.favouriteTeam} />
              {half.team}
            </span>
            <OverallLine standing={half.overall} compact />
          </>
        );
        return half.href ? (
          <a key={half.key} href={half.href} className="profile__region">
            {body}
          </a>
        ) : (
          <div key={half.key} className="profile__region profile__region--on" aria-current="page">
            {body}
          </div>
        );
      })}
    </nav>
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
  const effect = buffEffect(week.buff);
  return (
    <>
      <WeekStep quiet className="profile__week" prev={hasPrev ? () => onWeek(week.week - 1) : undefined} next={hasNext ? () => onWeek(week.week + 1) : undefined}>
        <div className="profile__week-mid">
          <h2 className="profile__week-name">{weekOfSeason(week.week)}</h2>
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
        </div>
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
          <b className="num">{pointsOrNone(week.points)}</b>
          <FinalTag final={week.final} chip />
        </p>
        {week.highest !== undefined && week.highestBy ? (
          <GoLink className="profile__status-side" go={managerWeekGo(week.highestBy, week.week)}>
            <GoWord>{WORDS.highest}</GoWord> <b className="num">{week.highest}</b>
          </GoLink>
        ) : (
          <p className="profile__status-side" />
        )}
      </div>
    </>
  );
}

/**
 * The profile's head (What binds 2 to 4, 14 and 15). Left: the region's badge, the manager's flag and the team's name
 * on one line (spec/16: the flag stands by the team's name), then Overall as one line; no person's name, as no page
 * shows one (spec/08). Right: the week's figures, then Follow.
 * On a phone it reads down: whose page, the week, the total, Overall; Follow leaves for the foot bar. The week's keys
 * and figures are Points' alone: with no `week`, on History and Transfers, the right side is Follow (Craig, 24 Dec 2026).
 */
export function ProfileHead({
  manager,
  week,
  follow,
  onFollow,
  ...steps
}: { manager: ProfileManager; week?: PointsWeek; follow: FollowState; onFollow: () => void } & WeekSteps) {
  return (
    <header className="profile__head">
      <div className="profile__who">
        <div className="profile__title">
          <h1 className="profile__team">
            <RegionBadge region={REGION_KEY} className="profile__badge" />
            <Flag country={manager.country} className="profile__flag" />
            <span className="profile__team-box">
              <span className="profile__team-name" style={nameSize(manager.team)}>
                {manager.team}
              </span>
            </span>
          </h1>
        </div>
        {manager.regions ? <RegionHalves halves={manager.regions} /> : <OverallLine standing={manager.overall} className="profile__overall" />}
      </div>
      <div className="profile__figures">
        {week && <WeekFigures week={week} {...steps} />}
        {follow !== "self" && (
          <div className="profile__follow">
            <FollowKey follow={follow} onFollow={onFollow} />
          </div>
        )}
      </div>
    </header>
  );
}
