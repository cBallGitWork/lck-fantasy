import { useId, useState, type ReactNode } from "react";
import { Backdrop, Crest, cx, FinalTag, GoLink, LinkGo, LiveTag, NotFinalTag, PageFrame, pointsOf, TabPanel, Tabs, teamColour, VERSUS } from "../../parts";
import { PATHS } from "../../paths";
import type { SlotKey } from "../../rift";
import "./series.css";
import { RosterBoard } from "./Board";
import { EventsBoard } from "./EventsBoard";
import { StatsBoard } from "./StatsBoard";
import type { NextSeries, PlayedSeries, SeriesView, SeriesWhen, Side } from "./types";
import { gameName, scoreSaid, TAB_NAMES, TABS, whatLine, WORDS, wonBy, type SeriesTab } from "./words";

/** A team at its outer edge of the head (What binds 1): its crest on a tile of its colour, its code, its name where that is more than the code, its record. The loser's code drops to a light weight. */
function Team({ side, end, lost }: { side: Side; end: "home" | "away"; lost: boolean }) {
  return (
    <div className={cx("series__team", `series__team--${end}`, lost && "series__team--lost")}>
      <span className="series__tile" style={{ background: teamColour(side.code) }}>
        <Crest team={side.code} size="seriesHeadCrest" bare />
      </span>
      <div className="series__id">
        <b className="series__code">{side.code}</b>
        <p className="series__sub">
          {side.name !== side.code && <span>{side.name}</span>} <b className="num">{side.record}</b>
        </p>
      </div>
    </div>
  );
}

/**
 * The head is the score (What binds 1, 2 and 16): the back link top left; over the score one line, what the series is
 * and its date and time (yours), with no day; each team at its outer edge; in the centre, on the region's backdrop,
 * `figure` with `state` under it. Then the rule of each team's colour on its own half, edge to edge. The page's one h1
 * is the series (`T1 v DK`), unseen: the head draws it (UI-811).
 */
function Head({ home, away, when, loser, figure, state }: { home: Side; away: Side; when: SeriesWhen; loser?: "home" | "away"; figure: ReactNode; state: ReactNode }) {
  return (
    <>
      <header className="series__head">
        <h1 className="unseen">{`${home.code} ${VERSUS} ${away.code}`}</h1>
        <div className="series__crumb">
          <GoLink go={{ to: PATHS.hub }} className="link-go">
            {WORDS.backToHub}
          </GoLink>
        </div>
        <p className="series__caps">
          <span className="series__label">{whatLine(when.format, when.competition, when.week)}</span> <b className="num">{`${when.date} ${when.local}`}</b>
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
    <p className="series__digits num">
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

/** You and Average, ending the games' row (What binds 4 and 17): `You` with its figure on the yours fill, then `Average` and its figure, no worked difference; signed out or with no team, Average alone; You alone until there is an Average. */
function YouAverage({ line }: { line: PlayedSeries["line"] }) {
  if (line.you === null && line.average === null) return null;
  return (
    <p className="series__versus">
      {line.you !== null && (
        <span className="series__you">
          <span className="series__label">{WORDS.you}</span> <b className="num">{pointsOf(line.you)}</b>
        </span>
      )}
      {line.average !== null && (
        <span className="series__average">
          <span className="series__label">{WORDS.average}</span> <b className="num">{line.average}</b>
        </span>
      )}
    </p>
  );
}

/** A cell a game, side by side in one row (What binds 3): `Game 1`, a bar of the winner's colour, his crest and `T1 won`, the length and VOD ↗, no Player of the Game (Craig, 8 Dec 2026); a live game its Live tag and clock. Then You and Average. */
function Games({ series }: { series: PlayedSeries }) {
  return (
    <div className="series__games">
      {series.games.map((game, i) => (
        <div key={i} className="series__game">
          <b className="series__label">{gameName(i + 1)}</b>
          {"clock" in game ? (
            <>
              <LiveTag />
              <span className="series__len num">{game.clock}</span>
            </>
          ) : (
            <>
              {game.winner !== null && (
                <>
                  <i className="series__game-bar" style={{ background: teamColour(game.winner) }} aria-hidden="true" />
                  <Crest team={game.winner} size="crestCell" />
                  <span className="series__won">{wonBy(game.winner)}</span>
                </>
              )}
              <span className="series__len num">{game.length}</span>
              {game.vod && (
                <span className="series__go">
                  <LinkGo out={game.vod}>{WORDS.vod}</LinkGo>
                </span>
              )}
            </>
          )}
        </div>
      ))}
      <YouAverage line={series.line} />
    </div>
  );
}

/** The two tabs, centred over the spine in the shared display capitals (What binds 5), and the chosen one's board. `openRow` is the Player stats row that arrives opened. */
function Boards({ series, live, openOn, openRow }: { series: PlayedSeries; live: boolean; openOn: SeriesTab; openRow?: SlotKey }) {
  const id = useId();
  const [tab, setTab] = useState<SeriesTab>(openOn);
  return (
    <>
      <div className="series__tabs">
        <Tabs id={id} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={tab} onChoose={setTab} label={WORDS.tabs} display />
      </div>
      <TabPanel id={id}>{tab === "Events" ? <EventsBoard series={series} live={live} /> : <StatsBoard series={series} live={live} open={openRow} />}</TabPanel>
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

function Played({ series, live, final = false, account, openOn = "Events", openRow }: PlayedProps & { live: boolean; final?: boolean }) {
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
                <LinkGo go={{ to: PATHS.live }}>{WORDS.watch}</LinkGo>
              </span>
            </>
          ) : (
            <FinalTag final={final} chip />
          )
        }
      />
      <Games series={series} />
      {series.games.length > 0 && <Boards series={series} live={live} openOn={openOn} openRow={openRow} />}
    </PageFrame>
  );
}

/** Over, Not final until its points are: the loser's code and figure at a light weight, the coach's W +3 or L −1 (1440.png, 1440-21.png). Opens on Events unless `openOn` says. */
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
      <Head home={home} away={away} when={series.when} figure={<p className="series__digits series__digits--v">{VERSUS}</p>} state={<LinkGo go={{ to: PATHS.live }}>{WORDS.watch}</LinkGo>} />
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
