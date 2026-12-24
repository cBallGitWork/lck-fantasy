import { HangulBanner, PageFrame, PageHead, Placeholder, SeriesPanel, SideSponsor, TierMark } from "../../parts";
import { AllManagers, Following, type Cheering } from "./Band";
import "./home.css";
import { LineupPanel } from "./LineupPanel";
import { StreamPanel } from "./StreamPanel";
import { DeadlinePanel, Leagues, WeekPanel, type DeadlineKeys } from "./Side";
import type { HomeData } from "./types";
import { seriesTitle, WORDS } from "./words";

/** What Home's keys do; the route wires them. */
interface HomeActions extends Cheering, DeadlineKeys {
  onPickStream?: (id: string) => void;
}

/** The head (What binds 1): the team's name and its hangul banner in the favourite team's colours (spec/13); beside it Overall as a tier, its rank and move, the sponsor's badge. */
function HomeHead({ data }: { data: HomeData }) {
  return (
    <div className="home__head">
      <PageHead title={data.teamName} hangul={data.hangul && <HangulBanner hangul={data.hangul} team={data.favouriteTeam} className="home__banner" />} />
      <div className="home__tier">
        <TierMark standing={data.overall} />
        <span className="home__badge">
          <Placeholder word={WORDS.badge} fill />
        </span>
      </div>
    </div>
  );
}

/**
 * Home (docs/design/approved/home/): the head; the object (the stream while a series is live, else
 * the week's lineup); under it the week's series, Following and All managers; in the side column the
 * Deadline panel, the week's, Leagues and the sponsor.
 */
export function HomeView({ data, actions }: { data: HomeData; actions: HomeActions }) {
  const side = (
    <>
      {data.deadline && <DeadlinePanel deadline={data.deadline} onPickTeam={actions.onPickTeam} onTransfers={actions.onTransfers} />}
      {data.week && <WeekPanel week={data.week} />}
      <Leagues leagues={data.leagues} />
      <SideSponsor />
    </>
  );
  return (
    <PageFrame screen="home" active="home" account={data.teamName} side={side} sponsorNoted seriesLive={data.state === "live"}>
      <HomeHead data={data} />
      <p className="home__what">{WORDS.what}</p>
      {data.state === "live" ? <StreamPanel data={data} onPickStream={actions.onPickStream} /> : <LineupPanel data={data} buff={data.lineupBuff} />}
      <div className="home__under">
        {data.series.rows.length > 0 && <SeriesPanel title={seriesTitle(data.series.week)} series={data.series.rows} className="home__panel" />}
        {data.following && <Following following={data.following} sent={actions.sent} onCheer={actions.onCheer} />}
        {data.managers.length > 0 && <AllManagers weeks={data.managers} />}
      </div>
    </PageFrame>
  );
}
