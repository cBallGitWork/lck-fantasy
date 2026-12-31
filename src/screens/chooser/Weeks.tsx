import { bestOfWords, Crest, cx, VERSUS } from "../../parts";
import { PATHS } from "../../paths";
import { leagueColours } from "../../theme/tokens";
import { LeagueKey } from "./LeagueKey";
import { FAR, NEAR, type HomeRegions, type HomeSeries, startedIn, type SiteRegion } from "./regions";
import "./Weeks.css";
import { allSeries, WORDS } from "./words";

/** A series: each side's code outside its crest, the day and time between. */
const Series = ({ day, time, teams: [home, away] }: HomeSeries) => (
  <li className="chooser__series">
    <b className="chooser__team chooser__team--home">{home}</b>
    <span aria-hidden="true">
      <Crest team={home} size="chooserCrest" />
    </span>
    <span className="chooser__when num">
      <span className="unseen">{VERSUS} </span>
      <small className="chooser__day">{day}</small> {time}
    </span>
    <span aria-hidden="true">
      <Crest team={away} size="chooserCrest" />
    </span>
    <b className="chooser__team">{away}</b>
  </li>
);

/** A league's half: the week being picked for, its first series, the way to the rest, and the league's key again. */
function Half({ region, reads }: { region: SiteRegion; reads: HomeRegions }) {
  const { key, name, address } = region;
  const { week } = reads[key];
  const started = startedIn(reads);
  return (
    <section className={cx("chooser__half", region === FAR && "chooser__half--far")} aria-label={week ? `${name} ${week.week}` : name} style={leagueColours(name)}>
      <div className="chooser__half-head">
        <h2 className="chooser__half-name">{name}</h2>
        {week && (
          <p className="chooser__half-week">
            <b>{week.week}</b>
            {week.bestOf !== undefined && <span> {bestOfWords(week.bestOf)}</span>}
          </p>
        )}
      </div>
      {week && week.series.length > 0 && (
        <ul className="chooser__fixtures">
          {week.series.map((series) => (
            <Series key={series.id} {...series} />
          ))}
        </ul>
      )}
      {(week === null || week?.series.length === 0) && <p className="chooser__none">{WORDS.noWeek}</p>}
      <div className="chooser__half-foot">
        <a className="arrow-link hit-target" href={`${address}${PATHS.hub}`}>
          {allSeries(name)}
        </a>
        <LeagueKey region={region} read={reads[key]} beside={started !== undefined && started !== region} />
      </div>
    </section>
  );
}

/** The week's series, the two leagues meeting on the seam again. */
export function Weeks({ reads }: { reads: HomeRegions }) {
  return (
    <div className="chooser__weeks">
      <div className="chooser__weeks-over" aria-hidden="true" style={leagueColours(FAR.name)} />
      <div className="chooser__halves">
        <Half region={NEAR} reads={reads} />
        <Half region={FAR} reads={reads} />
      </div>
    </div>
  );
}
