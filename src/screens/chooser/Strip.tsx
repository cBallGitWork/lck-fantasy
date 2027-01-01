import type { ReactNode } from "react";
import { siteSeasonOf } from "../../../shared/region";
import { cx, emptySaid, HEADS, pointsOf, ShirtTile, TeamBar } from "../../parts";
import { isBench, ROLE_KEYS, ROLE_NAME, RoleIcon, SQUAD_SLOTS, type SquadSlot } from "../../rift";
import { formatMoney } from "../../../shared/money";
import { TEAMS, type HomeRegion, type KeptSquad, type SiteRegion, type TopWeek } from "./regions";
import "./Strip.css";
import { topScorers, WORDS } from "./words";

const placeName = (slot: SquadSlot) => (isBench(slot) ? HEADS.bench : ROLE_NAME[slot]);

/** A place's role on its shirt's corner; a bench place's order. */
const Corner = ({ slot }: { slot: SquadSlot }) => (
  <span className="chooser__corner on-plate">{isBench(slot) ? <b aria-hidden="true">{slot === "bench1" ? 1 : 2}</b> : <RoleIcon role={slot} solid unread className="chooser__corner-icon" />}</span>
);

/** A name as large as the plate allows: his letters fill its width at most, and never under the smallest size (approved/profile/ does the same). */
const fits = (name: string) => ({ fontSize: `max(var(--size-small), min(var(--m-chooser-nick), calc(100cqi / (${Math.max(name.length, 1)} * var(--share-display-letter)))))` });

/** One slat: a shirt on his team's colour, his name on the plate, and a figure at the foot. */
function Slat({ slot, team, name, children }: { slot: SquadSlot; team: string; name: string; children: ReactNode }) {
  return (
    <li className="chooser__slat">
      <ShirtTile team={team} size="slat" className="chooser__tile" />
      <Corner slot={slot} />
      <span className="chooser__plate on-plate">
        <span className="chooser__upright">
          <span className="unseen">{placeName(slot)} </span>
          <span className="chooser__code">
            <TeamBar team={team} />
            {team}
          </span>{" "}
          <b className="chooser__nick" style={fits(name)}>
            {name}
          </b>
        </span>
      </span>
      <span className="chooser__figure">
        <span className="chooser__upright num">{children}</span>
      </span>
    </li>
  );
}

function Empty({ slot }: { slot: SquadSlot }) {
  const place = placeName(slot);
  return (
    <li className="chooser__slat chooser__slat--empty">
      <span className="chooser__tile" aria-hidden="true">
        <b className="chooser__plus chooser__upright">+</b>
      </span>
      <Corner slot={slot} />
      <span className="chooser__plate on-plate">
        <b className="chooser__nick chooser__upright" aria-hidden="true" style={fits(place)}>
          {place}
        </b>
        <span className="unseen">{emptySaid(place, place)}</span>
      </span>
      <span className="chooser__figure" />
    </li>
  );
}

const keptSlats = ({ picks }: KeptSquad, currency: string) =>
  SQUAD_SLOTS.map((slot) => {
    const pick = picks[slot];
    return pick ? (
      <Slat key={slot} slot={slot} team={pick.team} name={pick.name}>
        <b className="chooser__price">{pick.priceWon === undefined ? "" : formatMoney(pick.priceWon, currency)}</b>
      </Slat>
    ) : (
      <Empty key={slot} slot={slot} />
    );
  });

const topSlats = ({ scorers }: TopWeek) =>
  scorers.map(({ slot, team, name, points }) => (
    <Slat key={slot} slot={slot} team={team} name={name}>
      <b className="chooser__points">{pointsOf(points)}</b>
      <small className="chooser__pts"> {WORDS.pts}</small>
    </Slat>
  ));

/** The ten teams' shirts, before a week has finished: nobody has scored, so there are no points to show. */
const teamSlats = (teams: readonly string[]) =>
  teams.map((team) => (
    <li key={team} className="chooser__slat">
      <ShirtTile team={team} size="slat" className="chooser__tile" />
      <span className="chooser__plate on-plate">
        <span className="chooser__upright chooser__code">
          <TeamBar team={team} />
          {team}
        </span>
      </span>
    </li>
  ));

/** While the week is read: the strip's place, with nothing said in it. */
const blankSlats = () =>
  ROLE_KEYS.map((slot) => (
    <li key={slot} className="chooser__slat chooser__slat--empty" aria-hidden="true">
      <span className="chooser__tile" />
      <span className="chooser__plate on-plate" />
      <span className="chooser__figure" />
    </li>
  ));

/**
 * A region's strip of shirts along the hero's foot, cut on the seam's slant: the squad started in this browser, else the last
 * finished week's top scorer in each role, else the ten teams (docs/design/approved/home-page/, What binds 4 and 9).
 */
export function Strip({ region: { key }, read: { top, kept } }: { region: SiteRegion; read: HomeRegion }) {
  const [label, slats, kind] = kept
    ? [WORDS.yourSquad, keptSlats(kept, siteSeasonOf(key).competition.currency), "chooser__strip--kept"]
    : top
      ? [topScorers(top.week), topSlats(top)]
      : top === null
        ? [WORDS.teams, teamSlats(TEAMS[key]), "chooser__strip--teams"]
        : ["", blankSlats()];
  return (
    <div className="chooser__strip-box">
      <p className="chooser__label" aria-hidden="true">
        {label}
      </p>
      <ul className={cx("chooser__strip", kind)} aria-label={label || undefined} aria-busy={label === "" || undefined}>
        {slats}
      </ul>
    </div>
  );
}
