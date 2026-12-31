import type { ReactNode } from "react";
import { REGION, SEASON_DATA } from "../../../shared/region";
import { CaptainMark, cx, PlayerName, pointsOf, ShirtTile, VERSUS } from "../../parts";
import { pathTo, rulesGo } from "../../paths";
import { exampleOf } from "../../fixtures/exampleWeek";
import { WeekRift } from "../../rift";
import "./Steps.css";
import { nineSaid, scoreSaid, times, WORDS } from "./words";

const EXAMPLE = exampleOf();
/** As many of the example league's rows as the picture shows. */
const LEAGUE_ROWS = 3;
const { budget, carryMultiplier } = SEASON_DATA.settings;

function Step({ n, name, said, children }: { n: number; name: string; said: string; children: ReactNode }) {
  return (
    <li className="chooser__step">
      <span className="chooser__step-no" aria-hidden="true">
        {n}
      </span>
      <div className="chooser__step-in">
        <h3 className="chooser__step-name">{name}</h3>
        <p className="chooser__step-said">{said}</p>
        <div className="chooser__step-picture">{children}</div>
      </div>
    </li>
  );
}

/** The Captain's week, game by game: the ones that count, the one dropped greyed, then his total. */
function CaptainWeek() {
  const { team, name, series, by, points } = EXAMPLE.captain;
  return (
    <div className="chooser__week">
      <PlayerName team={team} name={name} className="chooser__captain" />
      {series.map(({ against, games }) => (
        <span key={against} className="chooser__against">
          {VERSUS} {against}{" "}
          {games.map(({ points: game, counted }, i) =>
            counted ? (
              <b key={i} className="chooser__game num">
                {pointsOf(game)}{" "}
              </b>
            ) : (
              <span key={i} className="chooser__game chooser__game--dropped num">
                {pointsOf(game)}
                <span className="unseen"> {WORDS.dropped} </span>
              </span>
            ),
          )}
        </span>
      ))}
      <span className="chooser__sum">
        <span className="chooser__times">
          <CaptainMark size="state" /> {times(by)}
        </span>{" "}
        <b className="chooser__total num">{pointsOf(points)}</b>
      </span>
    </div>
  );
}

/** How it works: the example week on the Rift beside three steps, each in the game's own parts. */
export function Steps() {
  return (
    <section className="chooser__how" aria-label={WORDS.how}>
      <div className="chooser__how-in">
        <h2 className="unseen">{WORDS.how}</h2>
        <div className="chooser__rift">
          <WeekRift starters={EXAMPLE.week} label={WORDS.exampleWeek} />
        </div>
        <div className="chooser__steps">
          <ol className="chooser__step-list">
            <Step n={1} name={WORDS.nine} said={nineSaid(budget)}>
              <div className="chooser__nine" aria-hidden="true">
                {[...EXAMPLE.week, ...EXAMPLE.bench].map(({ team, name }) => (
                  <ShirtTile key={name} team={team} size="cell" />
                ))}
              </div>
            </Step>
            <Step n={2} name={WORDS.score} said={scoreSaid(carryMultiplier)}>
              <CaptainWeek />
            </Step>
            <Step n={3} name={WORDS.leagues} said={WORDS.join}>
              <ol className="chooser__league" aria-label={WORDS.exampleLeague}>
                {EXAMPLE.league.slice(0, LEAGUE_ROWS).map(({ name, points, yours }, i) => (
                  <li key={name} className={cx("chooser__rank", yours && "chooser__rank--yours")}>
                    <b className="num">{i + 1}</b> <span>{name}</span> <b className="num">{pointsOf(points)}</b>
                  </li>
                ))}
              </ol>
            </Step>
          </ol>
          <a className="chooser__rules arrow-link hit-target" href={`${REGION.address}${pathTo(rulesGo)}`}>
            {WORDS.fullRules}
          </a>
        </div>
      </div>
    </section>
  );
}
