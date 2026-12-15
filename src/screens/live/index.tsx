import { useState } from "react";
import { useDevState } from "../../parts";
import { STREAMS } from "../../fixtures/streams";
import { keepStream, keptStream, streamToPlay } from "../home/stream";
import { IDLE_STREAMS, LIVE_DOWN, LIVE_IDLE, LIVE_NOW } from "./fixtures";
import { LiveDown, LiveIdle, LiveNow } from "./LivePage";

export { LiveDown, LiveIdle, LiveNow } from "./LivePage";

/**
 * Live (docs/design/approved/live/), on the made-up Week 3 until the backend feeds it. It plays the
 * manager's kept pick while it is live, else the official English stream, and keeps each new pick
 * for next time, shared with Home (spec/12). `?state=idle` or `down` opens those pictures, in dev.
 */
export function LiveScreen() {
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
  return dev ?? <LiveNow {...LIVE_NOW} picker={picker} />;
}
