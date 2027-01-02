import type { ReactNode } from "react";
import { ArrowLink, cx, DOT, Empty, PageFrame, pointsOf, score as scoreText, TeamLine, useAnnounceChange } from "../../parts";
import { PATHS, SCREEN_NAME } from "../../paths";
import { LiveHead } from "./Head";
import { PointsPanel } from "./PointsPanel";
import { NextScreen, OtherSeries, playingOf, Screen, StreamPicker } from "./Stage";
import type { LiveBug, LiveDownProps, LiveIdleProps, LiveNowProps, Panel, Picker, WeekTotal } from "./types";
import { WORDS } from "./words";
// After the parts' and the Rift's CSS, so the page's own sizes for a shirt tile and a role's icon win; live.css last, for the phone's sizes.
import "./head.css";
import "./panel.css";
import "./stage.css";
import "./live.css";

/** What the live region says as a series moves: the score, then your week (`T1 1–0 DK · Your week 94`); the score alone with no week of yours yet. */
export const liveNews = (bug: LiveBug, week: WeekTotal | undefined) => `${bug.home} ${scoreText(bug.score)} ${bug.away}${week ? `${DOT}${WORDS.yourWeek} ${pointsOf(week.total)}` : ""}`;

/** Before your first deadline (#1059): No points yet where the points panel goes, and Pick Team, as Points. */
function NoPointsPanel() {
  return (
    <aside className="live__panel">
      <Empty title={WORDS.noPoints}>
        <ArrowLink go={{ to: PATHS.pickTeam }}>{SCREEN_NAME.pickTeam}</ArrowLink>
      </Empty>
    </aside>
  );
}

interface FrameProps {
  account: string;
  stage: string;
  /** The series being played, named in the head. */
  bug?: LiveBug;
  /** The two teams whose colours run under the head: those playing, or those next. */
  sides?: { home: string; away: string };
  screen: ReactNode;
  under?: ReactNode;
  picker: Picker;
  panel: Panel | null;
  /** The stage is another week than yours, so your points say theirs. */
  weekNamed?: boolean;
  down?: boolean;
}

/**
 * The page (approved/live/): the head, the series at its left and your week at its right, over the two teams' colours;
 * then the stream with its picker in the main column, and your players in the 420 column beside it. No side column of
 * the frame's: on a phone the stream stands between the head's two sides.
 */
function LiveFrame({ account, stage, bug, sides, screen, under, picker, panel, weekNamed, down }: FrameProps) {
  return (
    <PageFrame screen="live" active="live" account={account} seriesLive={bug !== undefined}>
      <div className="live">
        <LiveHead stage={stage} bug={bug} week={panel?.week} named={weekNamed} />
        {sides && <TeamLine home={sides.home} away={sides.away} className="live__sides" />}
        <div className={cx("page-frame__body live__work", sides && "live__work--sided")}>
          <div className="live__stage">
            {screen}
            <StreamPicker {...picker} />
            {under}
          </div>
          {panel ? <PointsPanel panel={panel} down={down} /> : <NoPointsPanel />}
        </div>
      </div>
    </PageFrame>
  );
}

/** A series live, or with `down` its feed down: the panel says so, and every point stays at the last reading (spec/11, Live). */
const Playing = ({ account, bug, panel, picker, down }: LiveNowProps & { down?: boolean }) => (
  <LiveFrame account={account} stage={bug.stage} bug={bug} sides={bug} screen={<Screen bug={bug} stream={playingOf(picker)} />} picker={picker} panel={panel} down={down} />
);

/** A series live: the stream, the series and your live points; a screen reader hears the score and your week as they move. */
export function LiveNow(props: LiveNowProps) {
  useAnnounceChange(liveNews(props.bug, props.panel?.week));
  return <Playing {...props} />;
}

/** The live feed down. */
export const LiveDown = (props: LiveDownProps) => <Playing {...props} down />;

/** Nothing live: the next series and a countdown in the stream's place, the streams off, then the day's others and the last played. */
export const LiveIdle = ({ account, stage, next, last, panel, picker }: LiveIdleProps) => (
  <LiveFrame account={account} stage={stage} sides={next} screen={next && <NextScreen next={next} />} under={<OtherSeries next={next} last={last} />} picker={picker} panel={panel} weekNamed={next !== undefined && next.week !== panel?.week.week} />
);
