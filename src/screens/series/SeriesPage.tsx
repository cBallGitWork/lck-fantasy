import { useId, useState, type ReactNode } from "react";
import { Crest, cx, DOT, FinalTag, GoLink, LineMark, LinkGo, LiveTag, MeDot, NotFinalTag, PageFrame, score, TabPanel, Tabs, Tag, teamColour, Time, VERSUS, weekLine } from "../../parts";
import { cardGo, PATHS } from "../../paths";
import "./series.css";
import { Board, gameWon, PlayerStats, Rosters } from "./TeamGrid";
import { Events } from "./Events";
import type { SeriesLine } from "../../../convex/gameweeks/seriesLine";
import type { NextSeries, PlayedSeries, SeriesView, SeriesWhen, Side } from "./types";
import { gameName, WORDS, wonBy } from "./words";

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

/** Games won each side, or `v` before the start; `turned` marks the side whose figure is turned over. */
type Middle = { games: readonly [number, number]; turned: readonly [boolean, boolean] } | null;

/**
 * The scorebug, as Live's (approved/series/, Scorebug): a bar of each team's colour at its outer edge,
 * its crest, code and record; between them a cell a team for its games won, the leader's turned over,
 * or `v` before the start. The loser's code drops to plain weight once final (spec/13-korean-touches.md:29).
 */
function Scorebug({ home, away, middle, loser }: { home: Side; away: Side; middle: Middle; loser?: "home" | "away" }) {
  const team = (side: Side, at: "home" | "away") => (
    <div
      className={cx("series__bug-team", `series__bug-team--${at}`, loser === at && "series__bug-team--lost")}
      style={at === "home" ? { borderLeftColor: teamColour(side.code) } : { borderRightColor: teamColour(side.code) }}
    >
      <Crest team={side.code} size="crestBug" />
      <b className="series__bug-code">{side.code}</b>
      <span className="series__bug-record num">{side.record}</span>
    </div>
  );
  return (
    <div className="series__bug">
      {team(home, "home")}
      {middle ? (
        <div className="series__bug-score num">
          <span className="unseen">{score(middle.games)}</span>
          {middle.games.map((won, i) => (
            <span key={i} className={cx("series__bug-figure", middle.turned[i] && "series__bug-figure--on")} aria-hidden="true">
              {won}
            </span>
          ))}
        </div>
      ) : (
        <div className="series__bug-score series__bug-score--v">{VERSUS}</div>
      )}
      {team(away, "away")}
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

/** `You 31 · Average 24`: no worked difference; signed out or with no team, `Average 24` alone. */
function YouAverage({ line }: { line: SeriesLine }) {
  return (
    <span className="series__versus">
      {line.you !== null && (
        <>
          <span className="series__you">
            {WORDS.you} <b className="num">{line.you}</b>
          </span>
          <i>{DOT}</i>
        </>
      )}
      {WORDS.average} <b className="num">{line.average}</b>
    </span>
  );
}

/** A game's Player of the Game, from either team's lines. */
const pogOf = (series: PlayedSeries, i: number) => [...series.home.players, ...series.away.players].find((p) => p.games[i]?.pog);

/** A line a game, side by side, its left edge the winner's colour: who won, the Player of the Game, the length and VOD ↗; a live game its Live tag and clock. */
function GameLines({ series }: { series: PlayedSeries }) {
  return (
    <div className={cx("series__games", series.games.length > 2 && "series__games--three")}>
      {series.games.map((game, i) => {
        const pog = pogOf(series, i);
        return (
          <div key={i} className="series__game-line" style={"winner" in game ? { borderLeftColor: teamColour(game.winner) } : undefined}>
            <b>{gameName(i + 1)}</b>
            {"clock" in game ? (
              <>
                <LiveTag />
                <span className="series__game-end num">{game.clock}</span>
              </>
            ) : (
              <>
                <Crest team={game.winner} size="crestGame" />
                <span className="series__won">{wonBy(game.winner)}</span>
                <span className="series__game-end series__pog">
                  {pog && (
                    <>
                      <LineMark kind="pog" label={WORDS.pog} />
                      <GoLink go={cardGo(pog.id, false)}>{pog.name}</GoLink>
                      {pog.mine && <MeDot />}
                    </>
                  )}
                </span>
                <span className="num">{game.length}</span>
                <LinkGo out={game.vod}>{WORDS.vod}</LinkGo>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

const TABS = [WORDS.events, WORDS.stats] as const;
export type SeriesTab = (typeof TABS)[number];

function Played({ series, live, account, tab: opened = WORDS.events }: { series: PlayedSeries; live: boolean; account: string | null; tab?: SeriesTab }) {
  const { home, away, games, when } = series;
  const [tab, setTab] = useState<SeriesTab>(opened);
  const tabsId = useId();
  const wins = (code: string) => games.filter((g) => gameWon(g, code)).length;
  const [h, a] = [wins(home.code), wins(away.code)];
  const loser = live || h === a ? undefined : h < a ? "home" : "away";
  // While live the leader's figure is turned over, both when level; once final, the winner's.
  const turned = [live ? h >= a : h > a, live ? a >= h : a > h] as const;
  return (
    <Frame home={home} away={away} account={account}>
      <Scorebug home={home} away={away} middle={{ games: [h, a], turned }} loser={loser} />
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
          <FinalTag final />
        )}
        <span>
          {when.format}
          {DOT}
          {whenLine(when)}
        </span>
      </Meta>
      <GameLines series={series} />
      <div className="series__tabs">
        <Tabs id={tabsId} tabs={TABS} chosen={tab} onChoose={setTab} label={WORDS.tabs} />
      </div>
      <TabPanel id={tabsId}>
        <Board home={home} away={away}>
          {tab === WORDS.events ? <Events series={series} live={live} /> : <PlayerStats series={series} />}
        </Board>
      </TabPanel>
    </Frame>
  );
}

/** Final: Events open first, the loser's code at plain weight, the coach's W +3 or L −1 (1440.png, 1440-21.png). */
export function SeriesFinal({ series, account, tab }: { series: PlayedSeries; account: string | null; tab?: SeriesTab }) {
  return <Played series={series} live={false} account={account} tab={tab} />;
}

/** Live: the live game's clock, `Not final`, and Watch › (1440-live.png). */
export function SeriesLive({ series, account, tab }: { series: PlayedSeries; account: string | null; tab?: SeriesTab }) {
  return <Played series={series} live account={account} tab={tab} />;
}

/** Before it starts: no tabs, both rosters facing each other, coach last (1440-next.png). */
export function SeriesNext({ series, account }: { series: NextSeries; account: string | null }) {
  const { home, away, when } = series;
  return (
    <Frame home={home} away={away} account={account}>
      <Scorebug home={home} away={away} middle={null} />
      <Meta when={when} watch>
        <Tag>{when.format}</Tag>
        <span>{whenLine(when)}</span>
      </Meta>
      <Board home={home} away={away}>
        <Rosters home={home} away={away} />
      </Board>
    </Frame>
  );
}

/** The Series page in whichever state its series is in. */
export function SeriesPage({ view, account }: { view: SeriesView; account: string | null }) {
  switch (view.state) {
    case "final":
      return <SeriesFinal series={view.series} account={account} />;
    case "live":
      return <SeriesLive series={view.series} account={account} />;
    case "next":
      return <SeriesNext series={view.series} account={account} />;
  }
}
