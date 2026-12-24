import { FootBar, PageFrame } from "../../parts";
import { AllManagers, Following, Leagues, WeekBlock, WeekSeries, type Cheering } from "./columns";
import { HomeHead, NextDeadlines, TeamKeys, type DeadlineKeys } from "./head";
import "./home.css";
import { LineupPanel } from "./Idle";
import { StreamPanel } from "./Live";
import type { HomeData } from "./types";
import { WORDS } from "./words";

/** What Home's keys do; the route wires them. */
interface HomeActions extends Cheering, DeadlineKeys {
  onPickStream?: (id: string) => void;
}

/**
 * Home (docs/design/approved/home/): the head, its right side the deadline; the object (the stream while a series is
 * live, else the week's lineup); then three columns that end level: the week's block over All managers, the week's
 * series, Leagues over Following. No side column. On a phone it is one column and Pick Team and Transfers are pinned
 * in the foot bar.
 */
export function HomePage({ data, actions }: { data: HomeData; actions: HomeActions }) {
  const { deadline, series } = data;
  const keys = { onPickTeam: actions.onPickTeam, onTransfers: actions.onTransfers };
  const doubts = deadline?.doubts ?? [];
  // The series are the lineup's own week's: each starter's series carry their day, and he stands in the list.
  const lineupSeries = data.state === "idle" && series.week === data.lineupWeek;
  return (
    <PageFrame screen="home" active="home" account={data.team} seriesLive={data.state === "live"}>
      <HomeHead data={data} {...keys} />
      {data.state === "live" ? (
        <StreamPanel data={data} onPickStream={actions.onPickStream} />
      ) : (
        <LineupPanel data={data} buff={data.lineupBuff} doubts={doubts} {...(lineupSeries && { week: series.rows })} />
      )}
      {deadline && <NextDeadlines next={deadline.next} strip />}
      <div className="home__columns">
        <div className="home__column">
          {data.week && <WeekBlock week={data.week} />}
          {(data.managers.length > 0 || data.week?.starFlop) && <AllManagers weeks={data.managers} starFlop={data.week?.starFlop} />}
        </div>
        <div className="home__column">{series.rows.length > 0 && <WeekSeries week={series.week} rows={series.rows} doubts={doubts} {...(data.state === "idle" && lineupSeries && { starters: data.lineup })} />}</div>
        <div className="home__column">
          <Leagues leagues={data.leagues} />
          {data.following && <Following following={data.following} sent={actions.sent} onCheer={actions.onCheer} />}
        </div>
      </div>
      {deadline && (
        <FootBar label={WORDS.yourTeam}>
          <TeamKeys {...keys} />
        </FootBar>
      )}
    </PageFrame>
  );
}
