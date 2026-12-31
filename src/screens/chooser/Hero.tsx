import { siteSeasonOf } from "../../../shared/region";
import { Backdrop, cx, DEADLINE, RegionBadge } from "../../parts";
import { leagueColours } from "../../theme/tokens";
import "./Hero.css";
import { LeagueKey } from "./LeagueKey";
import { FAR, NEAR, type HomeRegion, type HomeRegions, startedIn, type SiteRegion } from "./regions";
import { Strip } from "./Strip";
import { LEAGUE_LINE, moneyLeft, pickedOf, picksToGo, TITLE, WORDS } from "./words";

/** The title and the line under it: what Flol is, or, back with a squad started, how many are left to pick and by when. `copy` is
 *  the one drawn again over the seam in the second league's ink, never read out. */
function Say({ reads, copy = false }: { reads: HomeRegions; copy?: boolean }) {
  const started = startedIn(reads);
  const Title = copy ? "p" : "h1";
  if (!started) {
    return (
      <div className="chooser__say">
        <Title className="chooser__title">
          {TITLE.map((word) => (
            <span key={word}>{word} </span>
          ))}
        </Title>
        <p className="chooser__pitch">
          {WORDS.pitch} <span className="chooser__start">{WORDS.start}</span>
        </p>
      </div>
    );
  }
  const { kept, picking } = reads[started.key];
  return (
    <div className="chooser__say">
      <Title className="chooser__title">{picksToGo(kept!.left)}</Title>
      <p className="chooser__pitch">
        {kept!.bank !== undefined && `${moneyLeft(kept!.bank, siteSeasonOf(started.key).competition.currency)} `}
        {picking && (
          <>
            {DEADLINE} <b className="num">{picking.deadline}</b>
          </>
        )}
      </p>
    </div>
  );
}

/** Under a league's name: where it is and its deadline, or how much of the squad started there is picked. */
function Line({ region: { key }, read: { picking, kept } }: { region: SiteRegion; read: HomeRegion }) {
  if (kept) {
    return (
      <p className="chooser__line">
        <b className="num">{pickedOf(kept.size - kept.left, kept.size)}</b> {WORDS.picked}
      </p>
    );
  }
  return (
    <p className="chooser__line">
      <span className="chooser__home">{LEAGUE_LINE[key]}</span>
      {picking && !picking.inviteOnly && (
        <span className="chooser__due">
          {" "}
          {DEADLINE} <b className="num">{picking.deadline}</b>
        </span>
      )}
    </p>
  );
}

/** A league's side of the hero in its own colours: its badge, name and deadline, its key, and its strip of shirts. */
function Side({ region, reads }: { region: SiteRegion; reads: HomeRegions }) {
  const { key, name } = region;
  const read = reads[key];
  const started = startedIn(reads);
  const beside = started !== undefined && started !== region;
  const far = region === FAR;
  return (
    <section className={cx("chooser__side", far && "chooser__side--far", beside && "chooser__side--beside")} aria-label={name} style={leagueColours(name)}>
      {far && <Backdrop region={key} className="chooser__side-backdrop" />}
      <div className="chooser__door">
        <div className="chooser__id">
          <RegionBadge region={key} large className="chooser__badge" />
          <div className="chooser__lock">
            <h2 className="chooser__name">{name}</h2>
            <Line region={region} read={read} />
          </div>
        </div>
        <LeagueKey region={region} read={read} beside={beside} />
      </div>
      <Strip region={region} read={read} />
    </section>
  );
}

/**
 * The first screen: the title over two leagues that meet on a slant, as a draft's two sides do, each with its key and its shirts.
 * A squad started here takes the room: nine places, and the seam moves over (docs/design/approved/home-page/, What binds).
 */
export function Hero({ reads }: { reads: HomeRegions }) {
  const started = startedIn(reads);
  return (
    <div className={cx("chooser__hero", started && "chooser__hero--back", started === FAR && "chooser__hero--back-far")}>
      <Backdrop region={NEAR.key} className="chooser__brush" />
      <div className="chooser__over" aria-hidden="true" style={leagueColours(FAR.name)}>
        <div className="chooser__over-in">
          <Backdrop region={FAR.key} className="chooser__bands" />
          <div className="chooser__frame">
            <Say reads={reads} copy />
          </div>
        </div>
      </div>
      <div className="chooser__frame">
        <Say reads={reads} />
        <Side region={NEAR} reads={reads} />
        <Side region={FAR} reads={reads} />
      </div>
    </div>
  );
}
