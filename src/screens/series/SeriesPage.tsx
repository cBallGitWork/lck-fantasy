import type { ReactNode } from "react";
import { Crest, cx, DOT, FinalTag, GoLink, LinkGo, LiveTag, NotFinalTag, PageFrame, score, Tag, Time, VERSUS, weekLine } from "../../parts";
import { PATHS } from "../../paths";
import "./series.css";
import { gameWon, RosterList, TeamGrid } from "./TeamGrid";
import type { SeriesLine } from "../../../convex/gameweeks/seriesLine";
import type { NextSeries, PlayedSeries, SeriesView, SeriesWhen, Side } from "./types";
import { WORDS } from "./words";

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

function Played({ series, live, account }: { series: PlayedSeries; live: boolean; account: string | null }) {
  const { home, away, games, when } = series;
  const wins = (code: string) => games.filter((g) => gameWon(g, code)).length;
  const [h, a] = [wins(home.code), wins(away.code)];
  const loser = live || h === a ? undefined : h < a ? "home" : "away";
  return (
    <Frame home={home} away={away} account={account}>
      <Scorebug home={home} away={away} middle={score([h, a])} loser={loser} />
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
      <div className="series__two">
        <TeamGrid team={home} games={games} week={when.week} details />
        <TeamGrid team={away} games={games} week={when.week} />
      </div>
    </Frame>
  );
}

/** Final: both grids, the loser's code at plain weight, the coach's W +3 or L −1 (1440.png, 1440-21.png). */
export function SeriesFinal({ series, account }: { series: PlayedSeries; account: string | null }) {
  return <Played series={series} live={false} account={account} />;
}

/** Live: the live game's clock, `Not final`, and Watch › (1440-live.png). */
export function SeriesLive({ series, account }: { series: PlayedSeries; account: string | null }) {
  return <Played series={series} live account={account} />;
}

/** Before it starts: both rosters, coach last (1440-next.png). */
export function SeriesNext({ series, account }: { series: NextSeries; account: string | null }) {
  const { home, away, when } = series;
  return (
    <Frame home={home} away={away} account={account}>
      <Scorebug home={home} away={away} middle={VERSUS} />
      <Meta when={when} watch>
        <Tag>{when.format}</Tag>
        <span>{whenLine(when)}</span>
      </Meta>
      <div className="series__two">
        <RosterList team={home} week={when.week} />
        <RosterList team={away} week={when.week} />
      </div>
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
