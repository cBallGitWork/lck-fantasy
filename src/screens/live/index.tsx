import { useState } from "react";
import { NeedsTeam, useDevState } from "../../parts";
import { STREAMS } from "../../fixtures/streams";
import { keepStream, keptStream, streamToPlay } from "../home/stream";
import { IDLE_STREAMS, LIVE_DOWN, LIVE_IDLE, LIVE_NOW } from "./fixtures";
import { LiveDown, LiveIdle, LiveNow } from "./LivePage";
import { ServerLive } from "./ServerLive";

export { LiveDown, LiveIdle, LiveNow } from "./LivePage";

/**
 * Live (docs/design/approved/live/): the manager's own week, or the made-up Week 3 where there is no server. It plays the
 * manager's kept pick while it is live, else the official English stream, and keeps each new pick
 * for next time, shared with Home (spec/12). With no team yet there is no Live: it goes to the pick-a-team page (Craig, 23 Dec 2026). `?state=idle` or `down` opens those pictures, in dev.
 */
export function LiveScreen() {
  return (
    <NeedsTeam page="live">
      <LiveWeek />
    </NeedsTeam>
  );
}

function LiveWeek() {
  const [picked, setPicked] = useState(() => streamToPlay(STREAMS, keptStream(STREAMS)));
  const onPick = (id: string) => {
    setPicked(id);
    keepStream(id);
  };
  const picker = { streams: STREAMS, picked, onPick };
  const dev = useDevState({
    idle: <LiveIdle {...LIVE_IDLE} picker={{ ...picker, streams: IDLE_STREAMS }} />,
    down: <LiveDown {...LIVE_DOWN} picker={picker} />,
  });
  if (dev === undefined && import.meta.env.VITE_CONVEX_URL) return <ServerLive picker={picker} />;
  return dev ?? <LiveNow {...LIVE_NOW} picker={picker} />;
}
