import { cx, FootBar, PageFrame } from "../../parts";
import { AllManagers, Following, Leagues, WeekBlock, WeekSeries, type Cheering } from "./columns";
import { HomeHead, NextDeadlines, TeamKeys, type DeadlineKeys } from "./head";
import "./home.css";
import { LineupPanel } from "./LineupPanel";
import { StreamPanel } from "./StreamPanel";
import type { HomeData } from "./types";
import { splitDeadlines, WORDS } from "./words";

/** What Home's keys do; the route wires them. */
interface HomeActions extends Cheering, DeadlineKeys {
  onPickStream?: (id: string) => void;
}

/**
 * Home (docs/design/approved/home/): the head, the last week at its left and the deadline at its right; the object (the stream while a series is
 * live, else the week's lineup); then three columns that end level: All managers over the next deadlines, the week's
 * series, Leagues over Following. No side column. On a phone it is one column and Pick Team and Transfers are pinned
 * in the foot bar. Between the splits (approved/between-splits/) there is no object, no series and no foot bar: the week
 * that ended the split over All managers, then Leagues, then Following, in three equal columns.
 */
export function HomePage({ data, actions }: { data: HomeData; actions: HomeActions }) {
  const { deadline, series } = data;
  const keys = { onPickSquad: actions.onPickSquad, onPickTeam: actions.onPickTeam, onTransfers: actions.onTransfers };
  // The series are the lineup's own week's: each starter's series carry their day, and he stands in the list.
  // The warnings are for the week being picked for, so the week still being played shows none.
  const lineupDoubts = data.state === "idle" && data.lineupWeek === deadline?.week ? deadline.doubts : [];
  const lineupSeries = data.state === "idle" && series.week === data.lineupWeek;
  const between = data.state === "break";
  const leagues = <Leagues leagues={data.leagues} />;
  return (
    <PageFrame screen="home" active="home" account={data.team} seriesLive={data.state === "live"}>
      <HomeHead data={data} {...keys} />
      {data.state === "live" ? (
        <StreamPanel data={data} onPickStream={actions.onPickStream} />
      ) : (
        data.state === "idle" && <LineupPanel data={data} buff={data.lineupBuff} doubts={lineupDoubts} {...(lineupSeries && { week: series.rows })} />
      )}
      {deadline && <NextDeadlines next={deadline.next} as="strip" />}
      {between && data.next && <NextDeadlines next={data.next.deadlines} title={splitDeadlines(data.next.split)} as="strip" />}
      <div className={cx("home__columns", between && "page-frame__body home__columns--break")}>
        <div className="home__column">
          {between && data.week && <WeekBlock week={data.week} now={series.week} />}
          {(data.managers.length > 0 || data.week?.starFlop) && <AllManagers weeks={data.managers} starFlop={data.week?.starFlop} now={series.week} />}
          {deadline && <NextDeadlines next={deadline.next} />}
        </div>
        {between ? <div className="home__column">{leagues}</div> : <div className="home__column">{series.rows.length > 0 && <WeekSeries week={series.week} rows={series.rows} doubts={lineupDoubts} {...(data.state === "idle" && lineupSeries && { starters: data.lineup })} />}</div>}
        <div className={cx("home__column", !between && "home__column--under")}>
          {!between && leagues}
          <Following following={data.following} followsNoOne={data.followsNoOne} requests={data.requests} now={series.week} sent={actions.sent} onCheer={actions.onCheer} />
        </div>
      </div>
      {deadline && (
        <FootBar label={WORDS.yourTeam}>
          <TeamKeys needsTeam={deadline.needsTeam} {...keys} />
        </FootBar>
      )}
    </PageFrame>
  );
}
