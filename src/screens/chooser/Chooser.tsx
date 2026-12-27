import type { CSSProperties } from "react";
import lckTeams from "../../../data/lck/teams.json";
import lecTeams from "../../../data/lec/teams.json";
import { SITE_REGIONS, type RegionKey } from "../../../shared/region";
import { bestOf, Crest, DEADLINE, Loading, LOG_IN, Logo, RIOT_NOTICE, SectionHead, VERSUS } from "../../parts";
import { PATHS, PRODUCT } from "../../paths";
import { leagueOf, themeVars, tokensOf } from "../../theme/tokens";
import { BigBadge } from "./BigBadge";
import "./chooser.css";
import { LEAGUE_LINE, PICK, WORDS } from "./words";

/** A series of the week, its time in the visitor's own zone (`Wed 8:00am`). */
export interface ChooserSeries {
  id: string;
  when: string;
  teams: readonly [string, string];
  bestOf?: number;
}

/** A region's week: its name (`Split 1 · Week 4`), its deadline and countdown, and its series. */
export interface ChooserWeek {
  week: string;
  deadline: { local: string; countdown: string };
  series: readonly ChooserSeries[];
}

export type SiteRegion = (typeof SITE_REGIONS)[number];

/** A region's week; undefined while it is read, null with none to come. */
export type WeekRead = ChooserWeek | null | undefined;

export interface ChooserProps {
  /** Reads a region's week: each half calls it once, so it may be a hook (the server's read). */
  useWeek: (region: SiteRegion) => WeekRead;
  onLogIn: () => void;
}

/** Each region's ten teams, in its data's order. */
const TEAMS: Record<RegionKey, readonly string[]> = { lck: lckTeams.teams.map((team) => team.code), lec: lecTeams.teams.map((team) => team.code) };

/** A half in its own league's colours, so the choice shows what each region looks like (approved/regions/, chooser.html). */
const leagueColours = (name: string) => Object.fromEntries(themeVars(tokensOf(leagueOf(name)))) as CSSProperties;

/** A team's crest in a series' row, between its code and the `v`. */
const SeriesCrest = ({ team }: { team: string }) => (
  <span className="chooser__mark">
    <Crest team={team} size="chooserSeriesCrest" />
  </span>
);

function Week({ week, hub }: { week: WeekRead; hub: string }) {
  return (
    <section className="chooser__week">
      <SectionHead band>{WORDS.thisWeek}</SectionHead>
      {week === undefined ? (
        <Loading label={WORDS.loading} />
      ) : week === null || week.series.length === 0 ? (
        <p className="chooser__none">{WORDS.noWeek}</p>
      ) : (
        <table className="chooser__series">
          <tbody>
            {week.series.map(({ id, when, teams: [home, away], bestOf: games }) => (
              <tr key={id}>
                <td className="chooser__when num">{when}</td>
                <td className="chooser__home">
                  <b>{home}</b>
                  <SeriesCrest team={home} />
                </td>
                <td className="chooser__v">{VERSUS}</td>
                <td>
                  <SeriesCrest team={away} />
                  <b>{away}</b>
                </td>
                <td className="chooser__bo">{games === undefined ? "" : bestOf(games)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="chooser__more">
        <a href={hub}>{WORDS.allSeries}</a>
      </p>
    </section>
  );
}

function Half({ region, useWeek }: { region: SiteRegion; useWeek: ChooserProps["useWeek"] }) {
  const week = useWeek(region);
  const { key, name, address } = region;
  const line = LEAGUE_LINE[key];
  return (
    <section className={`chooser__half chooser__half--${key}`} aria-label={name} style={leagueColours(name)}>
      <div className="chooser__head">
        <BigBadge region={key} />
        <div className="chooser__lock">
          <h1 className="chooser__name">{name}</h1>
          <p className="chooser__line" lang={line.lang}>
            {line.text}
          </p>
          {week && (
            <p className="chooser__due">
              {week.week}{" "}
              <span className="chooser__deadline">
                {DEADLINE} <b className="num">{week.deadline.local}</b> <b className="num">{week.deadline.countdown}</b>
              </span>
            </p>
          )}
          <a className="main-action__key main-action__key--link chooser__key" href={address}>
            {PICK[key]}
          </a>
        </div>
      </div>
      <ul className="chooser__teams" aria-label={WORDS.teams}>
        {TEAMS[key].map((team) => (
          <li key={team} className="chooser__team">
            <Crest team={team} size="chooserCrest" />
            <span aria-hidden="true">{team}</span>
          </li>
        ))}
      </ul>
      <Week week={week} hub={`${address}${PATHS.hub}`} />
    </section>
  );
}

/**
 * Bare flol.gg (spec/16, One account, two regions; approved/regions/, 1440.png): a visitor picks the LCK or the LEC. Each
 * region side by side, on its own ground: its badge, its week and deadline, its one key, its ten teams and the week's
 * series. A key opens the region's address, which shows a visitor its landing page (spec/09). Every link loads the page,
 * since a region is read as the page loads.
 */
export function Chooser({ useWeek, onLogIn }: ChooserProps) {
  return (
    <div className="chooser" data-screen="chooser">
      <nav className="chooser__top" aria-label={PRODUCT}>
        <Logo />
        <button type="button" className="chooser__log-in" onClick={onLogIn}>
          {LOG_IN}
        </button>
      </nav>
      <main id="main" className="chooser__pick" tabIndex={-1}>
        {SITE_REGIONS.map((region) => (
          <Half key={region.key} region={region} useWeek={useWeek} />
        ))}
      </main>
      <footer className="chooser__foot">
        <p>{RIOT_NOTICE}</p>
      </footer>
    </div>
  );
}
