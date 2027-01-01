import { useId, type ReactNode } from "react";
import { REGION, REGION_KEY, SEASON_DATA } from "../../../shared/region";
import { Backdrop, BREAK_WORDS, CaptainMark, CountdownFigures, Crest, cx, formatWon, gameNo, ArrowLink, MainLink, PageFrame, PlayerName, pointsOf, regionTeams, result, SectionHead, ShirtTile, splitOver, TierCrest, tierName, Time, VERSUS } from "../../parts";
import { PATHS, rulesGo } from "../../paths";
import { exampleOf } from "../../fixtures/exampleWeek";
import { ROLE_NAME, RoleIcon, WeekRift, type NextSplit } from "../../rift";
import "./landing.css";
import { bestPerSeries, captainSum, runYourOwn, whatFlolIs, WORDS } from "./words";

export interface LandingProps {
  /** The next deadline in the visitor's own time; null until it is read, and once the season's have all passed. */
  deadline: { local: string; countdown: string } | null;
  /** Between two splits, when nobody can pick: the one that ended, and the next, null until its dates are out. */
  between: { over: string; next: NextSplit | null } | null;
  /** Once the server says sign-up is shut, why, in its key's place: nothing is left to pick for (#1224). Null while it is open or loading. */
  shut: string | null;
  /** While sign-up is by invite only and this visitor holds no invite, so picking would end in a refusal (spec/09, #1352). */
  inviteOnly: boolean;
  onLogIn: () => void;
}

const EXAMPLE = exampleOf();
const { budget, scoring } = SEASON_DATA.settings;
const FRONT_DOOR = { to: PATHS.createTeam } as const;

/** The region's backdrop. The LCK's strokes are turned to sweep out from the page's left edge. */
const Brush = () => <Backdrop className={cx("landing__backdrop", REGION_KEY === "lck" && "landing__backdrop--turned")} />;

/** A label over a day and time. */
function When({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="landing__when">
      <span className="caps-label">{label}</span> <b>{children}</b>
    </p>
  );
}

/** What Flol is and the one key, or, between the splits, when picking opens (What binds 2; Between the splits 1), or, with nothing to pick for, that sign-up is shut,
 *  or, by invite only with none held, when it opens. */
function Pitch({ between, shut, inviteOnly }: Pick<LandingProps, "between" | "shut" | "inviteOnly">) {
  return (
    <section className="landing__pitch">
      <h1 className="landing__title">{runYourOwn(REGION.name)}</h1>
      <p className="landing__say">{whatFlolIs(REGION_KEY)}</p>
      {between ? (
        <div className="landing__opens">
          <Brush />
          <b className="landing__over">{splitOver(between.over)}</b>
          {between.next && (
            <>
              <When label={BREAK_WORDS.pickingOpens}>
                <Time local={between.next.opens} sans />
              </When>
              <CountdownFigures words={between.next.countdown} part="display-face" className="landing__count" />
            </>
          )}
        </div>
      ) : shut ? (
        <div className="landing__opens">
          <Brush />
          <b className="landing__over">{WORDS.shut}</b>
          <p className="landing__start">{shut}</p>
        </div>
      ) : inviteOnly ? (
        <div className="landing__opens">
          <Brush />
          <b className="landing__over">{WORDS.inviteOnly}</b>
        </div>
      ) : (
        <>
          <MainLink go={FRONT_DOOR} className="landing__key">
            {WORDS.pick}
          </MainLink>
          <p className="landing__start">{WORDS.start}</p>
        </>
      )}
    </section>
  );
}

/** The league's crests, each over its code; none can be chosen (What binds 3). */
function Teams() {
  return (
    <ul className="landing__teams" aria-label={WORDS.teams}>
      {regionTeams.map((team) => (
        <li key={team} className="landing__team">
          <Crest team={team} size="landingCrest" />
          <span aria-hidden="true">{team}</span>
        </li>
      ))}
    </ul>
  );
}

/** One of the four steps: its number and name on a band, then its picture (What binds 5). */
function Step({ n, name, className, children }: { n: number; name: string; className: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="landing__step" aria-labelledby={id}>
      <SectionHead band id={id} className="landing__step-head">
        <span className="landing__step-no">{n}</span> {name}
      </SectionHead>
      <div className={cx("landing__picture", className)}>{children}</div>
    </section>
  );
}

function Squad() {
  const nine = [...EXAMPLE.week.map(({ team, name, slot }) => ({ team, name, place: ROLE_NAME[slot] })), ...EXAMPLE.bench.map((player) => ({ ...player, place: WORDS.bench }))];
  return (
    <Step n={1} name={WORDS.squad} className="landing__squad">
      <ul className="landing__nine">
        {nine.map(({ team, name, place }) => (
          <li key={name} className="landing__cell">
            <ShirtTile team={team} size="cell" />
            <span className="landing__place on-plate">{place}</span>
          </li>
        ))}
      </ul>
      <p className="landing__line landing__budget">
        {WORDS.budget} <b>{formatWon(budget)}</b>
      </p>
    </Step>
  );
}

/** A player in a step: a size down from a row's. */
const Named = ({ team, name }: { team: string; name: string }) => <PlayerName team={team} name={name} className="landing__player" classes={{ name: "landing__player-name" }} />;

function Starters() {
  return (
    <Step n={2} name={WORDS.starters} className="landing__starters">
      <ul className="landing__list">
        {EXAMPLE.week.map(({ slot, team, name, captain }) => (
          <li key={slot} className="landing__starter">
            <RoleIcon role={slot} solid unread className="landing__role" />
            <span className="landing__slot">{ROLE_NAME[slot]}</span>
            <Named team={team} name={name} />
            {captain && <CaptainMark size="state" className="landing__captain" />}
          </li>
        ))}
      </ul>
      <p className="landing__bench on-plate">{WORDS.bench}</p>
      <ol className="landing__list landing__list--bench">
        {EXAMPLE.bench.map(({ team, name }, i) => (
          <li key={name} className="landing__starter">
            <b className="landing__role num">{i + 1}</b>
            <span className="landing__slot" />
            <Named team={team} name={name} />
          </li>
        ))}
      </ol>
    </Step>
  );
}

function Points() {
  const { team, name, series, own, by, points } = EXAMPLE.captain;
  return (
    <Step n={3} name={WORDS.points} className="landing__points">
      <p className="landing__line">
        <Named team={team} name={name} />
        <span className="landing__note">{bestPerSeries(scoring.series.bestGames)}</span>
      </p>
      {series.map(({ against, score, games, points: scored }) => (
        <div key={against} className="landing__series">
          <span className="landing__against">
            {VERSUS} <Crest team={against} size="crestCell" /> {against} <small>{result(score)}</small>
          </span>
          <b className="landing__scored num">{pointsOf(scored)}</b>
          <span className="landing__games">
            {games.map(({ points: game, counted }, i) => {
              const words = (
                <>
                  {gameNo(i + 1)} <b className="num">{pointsOf(game)}</b>
                </>
              );
              return counted ? (
                <span key={i} className="landing__game">
                  {words}
                </span>
              ) : (
                <span key={i} className="landing__game landing__game--dropped">
                  {words}
                  <span className="unseen"> {WORDS.dropped}</span>
                </span>
              );
            })}
          </span>
        </div>
      ))}
      <p className="landing__line landing__sum">
        <span className="landing__captain-sum">
          <CaptainMark size="state" unread />
          {captainSum(own, by)}
        </span>
        <b className="num">{pointsOf(points)}</b>
      </p>
    </Step>
  );
}

function Friends() {
  return (
    <Step n={4} name={WORDS.friends} className="landing__friends">
      <p className="landing__line">
        <b>{WORDS.yourLeague}</b>
        <span className="landing__note">{WORDS.joinWithCode}</span>
      </p>
      <ol className="landing__table">
        {EXAMPLE.league.map(({ name, points, yours }, i) => (
          <li key={name} className={cx("landing__rank", yours && "landing__rank--yours on-plate")}>
            <b className="num">{i + 1}</b>
            <span>{name}</span>
            <b className="num">{pointsOf(points)}</b>
          </li>
        ))}
      </ol>
      <p className="landing__rank landing__rank--overall">
        <TierCrest tier={EXAMPLE.tier.tier} />
        <span>{WORDS.overall}</span>
        <b>{tierName(EXAMPLE.tier)}</b>
      </p>
    </Step>
  );
}

/** The foot strip: the next deadline and the key again; between the splits the next one's first deadline, and nothing with no dates (What binds 7; Between the splits 3 and 4), nor with sign-up shut or by invite only. */
function FootStrip({ deadline, between, shut, inviteOnly }: Pick<LandingProps, "deadline" | "between" | "shut" | "inviteOnly">) {
  if (between) {
    return (
      between.next && (
        <section className="landing__foot">
          <When label={`${REGION.season} ${between.next.split}`}>
            {BREAK_WORDS.firstDeadline} <Time local={between.next.firstDeadline} sans />
          </When>
        </section>
      )
    );
  }
  if (shut || inviteOnly) return null;
  return (
    <section className="landing__foot">
      <Brush />
      {deadline && (
        <>
          <When label={WORDS.nextDeadline}>
            <Time local={deadline.local} sans />
          </When>
          <CountdownFigures words={deadline.countdown} part="display-face" className="landing__count" />
        </>
      )}
      <MainLink go={FRONT_DOOR} className="landing__key landing__key--foot">
        {WORDS.pick}
      </MainLink>
    </section>
  );
}

/** The landing page (docs/design/approved/landing/): what Flol is, how it works in four steps, and one key to the front door. */
export function Landing({ deadline, between, shut, inviteOnly, onLogIn }: LandingProps) {
  return (
    <PageFrame screen="landing" account={null} onLogIn={onLogIn} flush>
      <div className="landing__hero">
        <Pitch between={between} shut={shut} inviteOnly={inviteOnly} />
        <div className="landing__rift">
          <WeekRift starters={EXAMPLE.week} label={WORDS.exampleWeek} />
        </div>
        <Teams />
      </div>
      <div className="landing__steps">
        <Squad />
        <Starters />
        <Points />
        <Friends />
      </div>
      <p className="landing__rules">
        <ArrowLink go={rulesGo}>{WORDS.fullRules}</ArrowLink>
      </p>
      <FootStrip deadline={deadline} between={between} shut={shut} inviteOnly={inviteOnly} />
    </PageFrame>
  );
}
