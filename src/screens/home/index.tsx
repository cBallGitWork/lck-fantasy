import { Navigate, useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { Loading, PageFrame, PageHead, useDevState, useFocusOnceLoaded, useSignIn } from "../../parts";
import { PATHS, SCREEN_NAME } from "../../paths";
import type { FollowingData } from "../following/feed";
import { FOLLOWING } from "../following/fixtures";
import { useCheerPicker, type Picking } from "../following/useCheerPicker";
import { HOME_LIVE, HOME_STATES } from "./fixtures";
import { HomePage } from "./Home";
import { keepStream, keptStream } from "./stream";
import type { HomeData } from "./types";

/**
 * Home in whichever state its data is in: a series live, or nothing live. `following` feeds the
 * cheer picker its Following panel opens (spec/14), Following's made-up Week 3 until the backend
 * feeds it (#89, #90); `initialPicking` opens the picker.
 */
export function Home({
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
      <HomePage data={data} actions={actions} />
      {cheering.sheet}
    </>
  );
}

/** The route: made-up data until the backend's query feeds it (issue #80), with the manager's kept
 *  stream pick. `?state=idle`, `boost` or `boost-live` opens the pictures' other states, in dev. */
export function HomeScreen() {
  if (!import.meta.env.VITE_CONVEX_URL) return <MadeUpHome />;
  return <ServerHome />;
}

/** On the server, a visitor lands on the pick-a-team page (spec/09), and so does a signed-in manager with
 *  no team yet (Craig, 8 Dec 2026); a manager with a team sees Home. Until both answers are in, it loads. */
export function ServerHome() {
  const { signedIn, signedOut } = useSignIn();
  const hasTeam = useQuery(api.signIn.store.hasTeam, signedIn ? REGION_SEASON : "skip");
  if (signedOut || hasTeam === false) return <Navigate to={PATHS.createTeam} replace />;
  if (hasTeam === undefined) return <LoadingHome />;
  return <MadeUpHome />;
}

/** Home before it knows whose it is: the front door's loading bars, and no team's name (plate.md, States). */
function LoadingHome() {
  useFocusOnceLoaded();
  return (
    <PageFrame screen="home" active="home" account={null}>
      <PageHead title={SCREEN_NAME.home} />
      <Loading />
    </PageFrame>
  );
}

function MadeUpHome() {
  const data = useDevState(HOME_STATES) ?? HOME_LIVE;
  const withPick = data.state === "live" ? { ...data, pickedStream: keptStream(data.streams) } : data;
  return <Home data={withPick} onPickStream={keepStream} />;
}
