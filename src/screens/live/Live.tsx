import type { ReactNode } from "react";
import { ArrowLink, DOT, Empty, PageFrame, pointsOf, score as scoreText, useAnnounceChange } from "../../parts";
import { PATHS, SCREEN_NAME } from "../../paths";
import { BugFinal, BugNow, LiveHead } from "./Head";
import { PointsPanel } from "./PointsPanel";
import { NextScreen, playingOf, Screen, StreamPicker } from "./Stage";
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

/**
 * The page (approved/live/): the head, the series at its left and your week at its right; under a heavy rule the
 * stream with its picker in the main column, and your players in the 420 column beside it. No side column of the
 * frame's: on a phone the stream stands between the head's two sides.
 */
function LiveFrame({ account, stage, bug, screen, picker, panel, down, seriesLive = true }: { account: string; stage?: string; bug?: ReactNode; screen: ReactNode; picker: Picker; panel: Panel | null; down?: boolean; seriesLive?: boolean }) {
  return (
    <PageFrame screen="live" active="live" account={account} seriesLive={seriesLive}>
      <div className="live">
        <LiveHead stage={stage} bug={bug} week={panel?.week} />
        <div className="page-frame__body live__work">
          <div className="live__stage">
            {screen}
            <StreamPicker {...picker} />
          </div>
          {panel ? <PointsPanel panel={panel} down={down} /> : <NoPointsPanel />}
        </div>
      </div>
    </PageFrame>
  );
}

/** A series live: the stream, the scorebug with the live game, your live points; a screen reader hears the score and your week as they move. */
export function LiveNow({ account, bug, panel, picker }: LiveNowProps) {
  useAnnounceChange(liveNews(bug, panel?.week));
  return <LiveFrame account={account} stage={bug.stage} bug={<BugNow bug={bug} />} screen={<Screen bug={bug} stream={playingOf(picker)} />} picker={picker} panel={panel} />;
}

/** The live feed down: the same page; the panel says so, and every point stays at the last reading (spec/11, Live). */
export function LiveDown({ account, bug, panel, picker }: LiveDownProps) {
  return <LiveFrame account={account} stage={bug.stage} bug={<BugNow bug={bug} />} screen={<Screen bug={bug} stream={playingOf(picker)} />} picker={picker} panel={panel} down />;
}

/** Nothing live: the next series and a countdown in the stream's place, the last series on the scorebug. */
export function LiveIdle({ account, next, last, panel, picker }: LiveIdleProps) {
  return <LiveFrame account={account} stage={last?.stage ?? next?.stage} bug={last && <BugFinal bug={last} />} screen={<NextScreen next={next} />} picker={picker} panel={panel} seriesLive={false} />;
}
