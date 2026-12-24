import { useNavigate } from "@tanstack/react-router";
import { NeedsTeam, useDevState } from "../../parts";
import { PATHS } from "../../paths";
import type { FollowingData } from "../following/rules";
import { FOLLOWING } from "../following/fixtures";
import { useCheerPicker, type Picking } from "../following/useCheerPicker";
import { HOME_LIVE, HOME_STATES } from "./fixtures";
import { HomeView } from "./HomeView";
import { ServerHome } from "./ServerHome";
import { keepStream, keptStream } from "./stream";
import type { HomeData } from "./types";

/**
 * Home in whichever state its data is in: a series live, or nothing live. `following` feeds the
 * cheer picker its Following panel opens (spec/14), Following's made-up Week 3 until the backend
 * feeds it (#89, #90); `initialPicking` opens the picker.
 */
export function HomePage({
  data,
  onPickStream,
  following = FOLLOWING,
  initialPicking = null,
}: {
  data: HomeData;
  onPickStream?: (id: string) => void;
  following?: FollowingData;
  initialPicking?: Picking | null;
}) {
  const navigate = useNavigate();
  const cheering = useCheerPicker(following, initialPicking);
  const actions = {
    onPickTeam: () => void navigate({ to: PATHS.pickTeam }),
    onTransfers: () => void navigate({ to: PATHS.transfers }),
    onPickStream,
    sent: cheering.data.sent,
    onCheer: cheering.open,
  };
  return (
    <>
      <HomeView data={data} actions={actions} />
      {cheering.sheet}
    </>
  );
}

/** The route, for a manager with a team; a visitor, or a manager with none, goes to the pick-a-team page (spec/09, spec/12). */
export function HomeScreen() {
  return (
    <NeedsTeam page="home">
      {import.meta.env.VITE_CONVEX_URL ? <ServerHome>{(data) => <HomePage data={data} onPickStream={keepStream} />}</ServerHome> : <MadeUpHome />}
    </NeedsTeam>
  );
}

/** Made-up data where there is no server, with the manager's kept stream pick.
 *  `?state=idle`, `boost` or `boost-live` opens the pictures' other states, in dev. */
function MadeUpHome() {
  const data = useDevState(HOME_STATES) ?? HOME_LIVE;
  const withPick = data.state === "live" ? { ...data, pickedStream: keptStream(data.streams) } : data;
  return <HomePage data={withPick} onPickStream={keepStream} />;
}
