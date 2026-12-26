import { useNavigate } from "@tanstack/react-router";
import { NeedsTeam, useDevState } from "../../parts";
import { PATHS } from "../../paths";
import type { FollowingData } from "../following/feed";
import { FOLLOWING } from "../following/fixtures";
import { useCheerPicker, type Picking } from "../following/useCheerPicker";
import type { HomeCheering } from "./columns";
import { HOME_LIVE, HOME_STATES } from "./fixtures";
import { HomePage } from "./Home";
import { ServerHome } from "./ServerHome";
import { keepStream, keptStream } from "./stream";
import type { HomeData } from "./types";

/** The made-up Home in whichever state its data is in: a series live, or nothing live. `following` feeds the cheer
 *  picker; `initialPicking` opens it. */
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
  const { data: cheered, open, sheet } = useCheerPicker(following, initialPicking);
  return <HomeWithKeys data={data} onPickStream={onPickStream} cheering={{ sent: cheered.sent, onCheer: open, sheet }} />;
}

/** Home with its keys working. */
function HomeWithKeys({ data, onPickStream, cheering: { sheet, ...cheering } }: { data: HomeData; onPickStream?: (id: string) => void; cheering: HomeCheering }) {
  const navigate = useNavigate();
  const actions = {
    onPickSquad: () => void navigate({ to: PATHS.createTeam }),
    onPickTeam: () => void navigate({ to: PATHS.pickTeam }),
    onTransfers: () => void navigate({ to: PATHS.transfers }),
    onPickStream,
    ...cheering,
  };
  return (
    <>
      <HomePage data={data} actions={actions} />
      {sheet}
    </>
  );
}

/** The route, for a manager with a team; a manager with none goes to the pick-a-team page (spec/12), and a visitor sees the landing page in its place (src/app/router.tsx). */
export function HomeScreen() {
  return (
    <NeedsTeam page="home">
      {import.meta.env.VITE_CONVEX_URL ? <ServerHome>{(data, cheering) => <HomeWithKeys data={data} onPickStream={keepStream} cheering={cheering} />}</ServerHome> : <MadeUpHome />}
    </NeedsTeam>
  );
}

/** Made-up data where there is no server, with the manager's kept stream pick.
 *  `?state=idle`, `buff` or `buff-live` opens the pictures' other states, in dev. */
function MadeUpHome() {
  const data = useDevState(HOME_STATES) ?? HOME_LIVE;
  const withPick = data.state === "live" ? { ...data, pickedStream: keptStream(data.streams) } : data;
  return <Home data={withPick} onPickStream={keepStream} />;
}
