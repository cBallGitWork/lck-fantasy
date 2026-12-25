import { NeedsTeam, useDevState } from "../../parts";
import { FOLLOWING, PICKER_AS_DRAWN } from "./fixtures";
// Before the page's own styles, as it loads the Rift's (tests/stylesOrder.test.ts).
import { ServerFollowing } from "./ServerFollowing";
import { FollowingPage } from "./FollowingPage";
import type { Picking } from "./useCheerPicker";

/** The Following page's route: a manager with no team follows nobody, so goes to pick one. */
export function FollowingScreen() {
  return <NeedsTeam page="following">{import.meta.env.VITE_CONVEX_URL ? <ServerFollowing /> : <MadeUpFollowing />}</NeedsTeam>;
}

/** The picture's made-up Week 3, where there is no server. `?state=truck` (its picture's name) opens the cheer picker, in dev. */
function MadeUpFollowing() {
  return <FollowingPage data={FOLLOWING} initialPicking={useDevState<Picking>({ truck: PICKER_AS_DRAWN })} />;
}
