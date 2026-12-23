import { useId, useState, type ReactNode } from "react";
import { Crest, cx, DOT, FinalTag, GoLink, LinkGo, LiveTag, NotFinalTag, PageFrame, pointsOf, score, TabPanel, Tabs, Tag, teamColour, Time, VERSUS, weekLine } from "../../parts";
import { PATHS } from "../../paths";
import "./series.css";
import { RosterBoard } from "./Board";
import { EventsBoard } from "./EventsBoard";
import { StatsBoard } from "./StatsBoard";
import type { NextSeries, PlayedSeries, SeriesView, SeriesWhen, Side } from "./types";
import { gameName, TAB_NAMES, TABS, WORDS, wonBy, type SeriesTab } from "./words";

/** The page, its one h1 the series (`T1 v DK`), unseen as Live's: the scorebug draws it (UI-811). */
function Frame({ home, away, account, children }: { home: Side; away: Side; account: string | null; children: ReactNode }) {
  return (
    <PageFrame screen="series" active="hub" account={account}>
      <h1 className="unseen">{`${home.code} ${VERSUS} ${away.code}`}</h1>
      <div className="series__crumb">
        <GoLink go={{ to: PATHS.hub }}>{WORDS.backToHub}</GoLink>
      </div>
      {children}
    </PageFrame>
  );
}

/** The scorebug: each team's crest, code and record in a box, the series score (or `v`) between (spec/13-korean-touches.md:29). */
function Scorebug({ home, away, middle, loser }: { home: Side; away: Side; middle: string; loser?: "home" | "away" }) {
  const named = (s: Side) => s.name !== s.code;
  return (
    <div className="series__bug">
      <div className={cx("series__bug-team", loser === "home" && "series__bug-team--lost")}>
        <Crest team={home.code} size="crestBug" />
        <b className="series__bug-code">{home.code}</b>
        <small className="quiet num">{named(home) ? `${home.name}${DOT}${home.record}` : home.record}</small>
      </div>
      <div className={cx("series__bug-score num", middle === VERSUS && "series__bug-score--v")}>{middle}</div>
      <div className={cx("series__bug-team series__bug-team--away", loser === "away" && "series__bug-team--lost")}>
        <small className="quiet num">{named(away) ? `${away.record}${DOT}${away.name}` : away.record}</small>
        <b className="series__bug-code">{away.code}</b>
        <Crest team={away.code} size="crestBug" />
      </div>
    </div>
  );
}

const whenLine = (w: SeriesWhen) => `${weekLine(w.competition, w.week)}${DOT}${w.day} ${w.date}`;

/** The line under the scorebug: its tags and words, the time, then Watch › while live or before,
 *  and `end` at the right. */
function Meta({ when, watch, end, children }: { when: SeriesWhen; watch: boolean; end?: ReactNode; children: ReactNode }) {
  return (
    <div className="series__meta">
      {children}
      <Time local={when.local} />
      {watch && <LinkGo go={{ to: PATHS.live }}>{WORDS.watch}</LinkGo>}
      {end}
    </div>
  );
}

/** `You 31 · Average 24`: no worked difference; signed out or with no team, `Average 24` alone; `You 31` alone until there is an Average. */
function YouAverage({ line }: { line: PlayedSeries["line"] }) {
  return (
    <span className="series__versus">
      {line.you !== null && (
        <>
          <span className="series__you">
            {WORDS.you} <b className="num">{pointsOf(line.you)}</b>
          </span>
          {line.average !== null && <i>{DOT}</i>}
        </>
      )}
      {line.average !== null && (
        <>
          {WORDS.average} <b className="num">{line.average}</b>
        </>
      )}
    </span>
  );
}

/** A line a game, side by side, its left edge the winner's colour: `Game 1`, his crest and `T1 won`, the length and VOD ↗, no Player of the Game (Craig, 8 Dec 2026); a live game its Live tag and clock. */
function GameLines({ series }: { series: PlayedSeries }) {
  return (
    <div className="series__games" style={{ gridTemplateColumns: `repeat(${series.games.length}, minmax(0, 1fr))` }}>
      {series.games.map((game, i) => {
        return "clock" in game ? (
          <div key={i} className="series__game-line">
            <b>{gameName(i + 1)}</b>
            <LiveTag />
            <span className="series__game-end num">{game.clock}</span>
          </div>
        ) : (
          <div key={i} className="series__game-line" style={game.winner === null ? undefined : { borderLeftColor: teamColour(game.winner) }}>
            <b>{gameName(i + 1)}</b>
            {game.winner !== null && (
              <>
                <Crest team={game.winner} size="crestGame" />
                <span className="series__won">{wonBy(game.winner)}</span>
              </>
            )}
            <span className="series__game-end num">{game.length}</span>
            {game.vod && <LinkGo out={game.vod}>{WORDS.vod}</LinkGo>}
          </div>
        );
      })}
    </div>
  );
}

/** The two tabs, centred over the spine, and the chosen one's board. */
function Boards({ series, live, openOn }: { series: PlayedSeries; live: boolean; openOn: SeriesTab }) {
  const id = useId();
  const [tab, setTab] = useState<SeriesTab>(openOn);
  return (
    <>
      <div className="series__tabs">
        <Tabs id={id} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={tab} onChoose={setTab} label={WORDS.tabs} />
      </div>
      <TabPanel id={id}>{tab === "Events" ? <EventsBoard series={series} live={live} /> : <StatsBoard series={series} live={live} />}</TabPanel>
    </>
  );
}

function Played({ series, live, final = false, account, openOn }: { series: PlayedSeries; live: boolean; final?: boolean; account: string | null; openOn: SeriesTab }) {
  const { home, away, when } = series;
  const [h, a] = series.score;
  const loser = live || h === a ? undefined : h < a ? "home" : "away";
  return (
    <Frame home={home} away={away} account={account}>
      <Scorebug home={home} away={away} middle={score(series.score)} loser={loser} />
      <Meta when={when} watch={live} end={<YouAverage line={series.line} />}>
        {live ? (
          <>
            <span className="series__tags">
              <LiveTag />
              <NotFinalTag />
            </span>
            <span>{WORDS.liveNote}</span>
          </>
        ) : (
          <FinalTag final={final} />
        )}
        <span>{[when.format, whenLine(when)].filter(Boolean).join(DOT)}</span>
      </Meta>
      {series.games.length > 0 && (
        <>
          <GameLines series={series} />
          <Boards series={series} live={live} openOn={openOn} />
        </>
      )}
    </Frame>
  );
}

/** Over, Not final until its points are: the loser's code at plain weight, the coach's W +3 or L −1 (1440.png, 1440-21.png). Opens on Events unless `openOn` says. */
export function SeriesFinal({ series, account, final = true, openOn = "Events" }: { series: PlayedSeries; account: string | null; final?: boolean; openOn?: SeriesTab }) {
  return <Played series={series} live={false} final={final} account={account} openOn={openOn} />;
}

/** Live: the live game's clock, `Not final`, and Watch › (1440-live.png). */
export function SeriesLive({ series, account, openOn = "Events" }: { series: PlayedSeries; account: string | null; openOn?: SeriesTab }) {
  return <Played series={series} live account={account} openOn={openOn} />;
}

/** Before it starts: both rosters facing each other, coach last, and no tabs (1440-next.png). */
export function SeriesNext({ series, account }: { series: NextSeries; account: string | null }) {
  const { home, away, when } = series;
  return (
    <Frame home={home} away={away} account={account}>
      <Scorebug home={home} away={away} middle={VERSUS} />
      <Meta when={when} watch>
        {when.format && <Tag>{when.format}</Tag>}
        <span>{whenLine(when)}</span>
      </Meta>
      <RosterBoard home={home} away={away} />
    </Frame>
  );
}

/** The Series page in whichever state its series is in. */
export function SeriesPage({ view, account }: { view: SeriesView; account: string | null }) {
  switch (view.state) {
    case "final":
    case "notFinal":
      return <SeriesFinal series={view.series} account={account} final={view.state === "final"} />;
    case "live":
      return <SeriesLive series={view.series} account={account} />;
    case "next":
      return <SeriesNext series={view.series} account={account} />;
  }
}
