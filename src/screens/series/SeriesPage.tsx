import { useId, type ReactNode } from "react";
import { Backdrop, BackKey, Crest, cx, FinalTag, gameNo, ArrowLink, LiveTag, NotFinalTag, PageFrame, pointsOf, TabPanel, Tabs, teamColour, useAddressTab, usePhone, VERSUS } from "../../parts";
import { PATHS } from "../../paths";
import type { SlotKey } from "../../rift";
import "./series.css";
import { RosterBoard } from "./Board";
import { EventsBoard } from "./EventsBoard";
import { StatsBoard } from "./StatsBoard";
import type { NextSeries, PlayedSeries, SeriesView, SeriesWhen, Side } from "./types";
import { gameName, scoreSaid, TAB_NAMES, TABS, whatLine, WORDS, wonBy, type SeriesTab } from "./words";

/** A team at its outer edge of the head (What binds 1): its crest with nothing behind it, its code, its name where that is more than the code, its record. The loser's code drops to a light weight. */
function Team({ side, end, lost }: { side: Side; end: "home" | "away"; lost: boolean }) {
  return (
    <div className={cx("series__team", `series__team--${end}`, lost && "series__team--lost")}>
      <span className="series__crest">
        <Crest team={side.code} size="seriesHeadCrest" bare />
      </span>
      <div className="series__id">
        <b className="series__code display-face">{side.code}</b>
        <p className="series__sub">
          {side.name !== side.code && <span>{side.name}</span>} <b className="num">{side.record}</b>
        </p>
      </div>
    </div>
  );
}

/**
 * The head is the score (What binds 1, 2 and 16): the back link top left; over the score one line, what the series is
 * and its day, date and time (yours); each team at its outer edge; in the centre, on the region's backdrop,
 * `figure` with `state` under it. Then the rule of each team's colour on its own half, edge to edge. The page's one h1
 * is the series (`T1 v DK`), unseen: the head draws it (UI-811).
 */
function Head({ home, away, when, loser, figure, state }: { home: Side; away: Side; when: SeriesWhen; loser?: "home" | "away"; figure: ReactNode; state: ReactNode }) {
  return (
    <>
      <header className="series__head">
        <h1 className="unseen">{`${home.code} ${VERSUS} ${away.code}`}</h1>
        <div className="series__crumb">
          <BackKey behind={{ to: PATHS.hub }} />
        </div>
        <p className="series__caps">
          <span className="series__label caps-label">{whatLine(when.format, when.competition, when.week)}</span> <b className="num">{`${when.day} ${when.local}`}</b>
        </p>
        <Team side={home} end="home" lost={loser === "home"} />
        <div className="series__score">
          <Backdrop className="series__backdrop" centred />
          {figure}
          <div className="series__state">{state}</div>
        </div>
        <Team side={away} end="away" lost={loser === "away"} />
      </header>
      <div className="series__sides" aria-hidden="true">
        <i style={{ background: teamColour(home.code) }} />
        <i style={{ background: teamColour(away.code) }} />
      </div>
    </>
  );
}

/** Each team's games won as the page's head figure, a dash between; the loser's drops to a light weight. */
function Digits({ series, loser }: { series: PlayedSeries; loser?: "home" | "away" }) {
  const [h, a] = series.score;
  return (
    <p className="series__digits display-face num">
      <span className="unseen">{scoreSaid(series.home.code, h, series.away.code, a)}</span>
      <span className={cx(loser === "home" && "series__digit--lost")} aria-hidden="true">
        {h}
      </span>
      <i aria-hidden="true" />
      <span className={cx(loser === "away" && "series__digit--lost")} aria-hidden="true">
        {a}
      </span>
    </p>
  );
}

/** You and Average, ending the games' row, a phone's aside (What binds 4): `You` with its figure on the yours fill, then `Average` and its figure, no worked difference; signed out or with no team, Average alone; You alone until there is an Average. */
function YouAverage({ line }: { line: PlayedSeries["line"] }) {
  if (line.you === null && line.average === null) return null;
  return (
    <p className="series__versus">
      {line.you !== null && (
        <span className="series__you">
          <span className="series__label caps-label">{WORDS.you}</span> <b className="num">{pointsOf(line.you)}</b>
        </span>
      )}
      {line.average !== null && (
        <span className="series__average">
          <span className="series__label caps-label">{WORDS.average}</span> <b className="num">{line.average}</b>
        </span>
      )}
    </p>
  );
}

/** The most games a phone sets on one line each, two to a row; past it a cell has two lines, and its VOD the arrow alone (What binds 17). */
const ONE_LINE_GAMES = 2;

/** A cell a game, side by side (What binds 3 and 17): its name, the winner's crest, the length and VOD ↗, no Player of the Game (Craig, 8 Dec 2026); a live game its Live tag and clock. Then You and Average, but on a phone. */
function Games({ series }: { series: PlayedSeries }) {
  const phone = usePhone();
  const tall = phone && series.games.length > ONE_LINE_GAMES;
  return (
    <div className={cx("series__games", tall && "series__games--tall")}>
      {series.games.map((game, i) => (
        <div key={i} className="series__game">
          <b className="series__label caps-label">{phone ? gameNo(i + 1) : gameName(i + 1)}</b>
          {"clock" in game ? (
            <LiveTag />
          ) : (
            game.winner !== null && (
              <span className="series__winner" role="img" aria-label={wonBy(game.winner)}>
                <Crest team={game.winner} size="crestBand" />
              </span>
            )
          )}
          <span className="series__len num">{"clock" in game ? game.clock : game.length}</span>
          {"vod" in game && game.vod && (
            <span className="series__vod">
              <ArrowLink out={game.vod}>{tall ? <span className="unseen">{WORDS.vod}</span> : WORDS.vod}</ArrowLink>
            </span>
          )}
        </div>
      ))}
      {!phone && <YouAverage line={series.line} />}
    </div>
  );
}

/** The two tabs on the band, centred over the spine (What binds 5), and the chosen one's board. `openRow` is the Player stats row that arrives opened. */
function Boards({ series, live, final, openOn, openRow }: { series: PlayedSeries; live: boolean; final: boolean; openOn: SeriesTab; openRow?: SlotKey }) {
  const id = useId();
  const [tab, setTab] = useAddressTab<SeriesTab>(TABS, openOn);
  return (
    <>
      <Tabs id={id} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={tab} onChoose={setTab} label={WORDS.tabs} band />
      <TabPanel id={id}>{tab === TABS[1] ? <EventsBoard series={series} final={final} /> : <StatsBoard series={series} live={live} open={openRow} />}</TabPanel>
    </>
  );
}

interface PlayedProps {
  series: PlayedSeries;
  account: string | null;
  openOn?: SeriesTab;
  /** The Player stats row that arrives opened, as the phone's pictures draw Mid's. */
  openRow?: SlotKey;
}

function Played({ series, live, final = false, account, openOn = TABS[0], openRow }: PlayedProps & { live: boolean; final?: boolean }) {
  const { home, away } = series;
  const [h, a] = series.score;
  const loser = live || h === a ? undefined : h < a ? "home" : "away";
  return (
    <PageFrame screen="series" active="hub" account={account}>
      <Head
        home={home}
        away={away}
        when={series.when}
        loser={loser}
        figure={<Digits series={series} loser={loser} />}
        state={
          live ? (
            <>
              <LiveTag chip />
              <NotFinalTag chip />
              <span className="series__go">
                <ArrowLink go={{ to: PATHS.live }}>{WORDS.watch}</ArrowLink>
              </span>
            </>
          ) : (
            <FinalTag final={final} chip />
          )
        }
      />
      <Games series={series} />
      {series.games.length > 0 && <Boards series={series} live={live} final={final} openOn={openOn} openRow={openRow} />}
    </PageFrame>
  );
}

/** Over, Not final until its points are: the loser's code and figure at a light weight, the coach's W +3 or L −1 (1440.png, 1440-three.png). Opens on Player stats unless `openOn` says. */
export function SeriesFinal({ final = true, ...props }: PlayedProps & { final?: boolean }) {
  return <Played {...props} live={false} final={final} />;
}

/** Live: the live game's clock, `Live` and `Not final` under the score, and Watch › (1440-live.png). */
export function SeriesLive(props: PlayedProps) {
  return <Played {...props} live />;
}

/** Before it starts: `v` where the score will be, Watch › under it, then both rosters facing each other, coach last, and no tabs (1440-next.png). */
export function SeriesNext({ series, account }: { series: NextSeries; account: string | null }) {
  const { home, away } = series;
  return (
    <PageFrame screen="series" active="hub" account={account}>
      <Head home={home} away={away} when={series.when} figure={<p className="series__digits display-face series__digits--v">{VERSUS}</p>} state={<ArrowLink go={{ to: PATHS.live }}>{WORDS.watch}</ArrowLink>} />
      <RosterBoard home={home} away={away} />
    </PageFrame>
  );
}

/** The Series page in whichever state its series is in. `openOn` and `openRow` open a played series as a picture draws it. */
export function SeriesPage({ view, account, ...opened }: { view: SeriesView; account: string | null } & Pick<PlayedProps, "openOn" | "openRow">) {
  switch (view.state) {
    case "final":
    case "notFinal":
      return <SeriesFinal series={view.series} account={account} final={view.state === "final"} {...opened} />;
    case "live":
      return <SeriesLive series={view.series} account={account} {...opened} />;
    case "next":
      return <SeriesNext series={view.series} account={account} />;
  }
}
