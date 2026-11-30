import { useDevState } from "../../parts";
import { FOLLOWING, PICKER_AS_DRAWN } from "./fixtures";
import { FollowingPage } from "./FollowingPage";
import type { Picking } from "./useCheerPicker";

/** The Following page's route, on the picture's made-up Week 3 until the backend feeds it (#89, #90). `?state=truck` (its picture's name) opens the cheer picker, in dev. */
export function FollowingScreen() {
  return <FollowingPage data={FOLLOWING} initialPicking={useDevState<Picking>({ truck: PICKER_AS_DRAWN })} />;
}
