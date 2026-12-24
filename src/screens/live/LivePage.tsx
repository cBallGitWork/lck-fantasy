import type { ReactNode } from "react";
import { DOT, PageFrame, Placeholder, pointsOf, score as scoreText, useAnnounceChange } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { PointsPanel } from "./PointsPanel";
import { BugFinal, BugNow, Idle, StreamPicker } from "./Stage";
import type { LiveBug, LiveDownProps, LiveIdleProps, LiveNowProps, Picker, WeekTotal } from "./types";
import { WORDS } from "./words";
// After the Rift's CSS, which Panel brings, so the page's own icon sizes win.
import "./live.css";

/** What the live region says as a series moves: the score, then your week (`T1 1–0 DK · Your week 94`). */
export const liveNews = (bug: LiveBug, week: WeekTotal) => `${bug.home} ${scoreText(bug.score)} ${bug.away}${DOT}${WORDS.yourWeek} ${pointsOf(week.total)}`;

/** The page: its h1, unseen, then the dark stage (stream, scorebug, picker) in the main column, your points beside it. */
function LiveFrame({ account, screen, bug, picker, panel, seriesLive = true }: { account: string; screen: ReactNode; bug: ReactNode; picker: Picker; panel: ReactNode; seriesLive?: boolean }) {
  return (
    <PageFrame screen="live" active="live" account={account} seriesLive={seriesLive} side={<div className="live__side">{panel}</div>}>
      <h1 className="unseen">{SCREEN_NAME.live}</h1>
      <div className="live__stage">
        <div className="live__screen">{screen}</div>
        <div className="live__bug">{bug}</div>
        <StreamPicker {...picker} />
      </div>
    </PageFrame>
  );
}

/** A series live: the stream, the scorebug with the live game, your live points; a screen reader hears the score and your week as they move. */
export function LiveNow({ account, bug, panel, picker }: LiveNowProps) {
  useAnnounceChange(liveNews(bug, panel.week));
  return (
    <LiveFrame
      account={account}
      screen={<Placeholder word={WORDS.stream} fill />}
      bug={<BugNow bug={bug} />}
      picker={picker}
      panel={<PointsPanel panel={panel} />}
    />
  );
}

/** The live feed down: the same stage; the panel says so, and every point stays at the last reading (spec/11, Live). */
export function LiveDown({ account, bug, panel, picker }: LiveDownProps) {
  return (
    <LiveFrame
      account={account}
      screen={<Placeholder word={WORDS.stream} fill />}
      bug={<BugNow bug={bug} />}
      picker={picker}
      panel={<PointsPanel panel={panel} down />}
    />
  );
}

/** Nothing live: the next series and a countdown, the last series on the scorebug. */
export function LiveIdle({ account, next, last, panel, picker }: LiveIdleProps) {
  return <LiveFrame account={account} screen={next && <Idle next={next} />} bug={last && <BugFinal bug={last} />} picker={picker} panel={<PointsPanel panel={panel} />} seriesLive={false} />;
}
