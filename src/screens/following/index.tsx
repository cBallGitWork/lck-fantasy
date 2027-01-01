import { SIGNED_IN } from "../../fixtures/week3";
import { NeedsTeam, useDevState } from "../../parts";
import { accept, block, cancelRequest, decline, removeFollower, unblock, unfollow, type FollowingData } from "./feed";
import { FOLLOWING, FOLLOWING_EMPTY, FOLLOWING_WAITING, PICKER_AS_DRAWN } from "./fixtures";
// Before the page's own styles, as it loads the Rift's (tests/stylesOrder.test.ts).
import { ServerFollowing } from "./ServerFollowing";
import { FollowingLists } from "./FollowingLists";
import type { ListKind } from "./Lists";
import { useCheerPicker, type Picking } from "./useCheerPicker";

/** The Following page's route: a manager with no team follows nobody, so goes to pick one. */
export function FollowingScreen() {
  return <NeedsTeam page="following">{import.meta.env.VITE_CONVEX_URL ? <ServerFollowing /> : <MadeUpFollowing />}</NeedsTeam>;
}

/** The picture's made-up Week 3, where there is no server. In dev, `?state=truck` (its picture's name) opens the cheer picker, `none` follows no one and `waiting` has asked one manager. */
function MadeUpFollowing() {
  const state = useDevState<{ data?: FollowingData; picking?: Picking }>({ truck: { picking: PICKER_AS_DRAWN }, none: { data: FOLLOWING_EMPTY }, waiting: { data: FOLLOWING_WAITING } });
  return <FollowingPage data={state?.data ?? FOLLOWING} initialPicking={state?.picking} />;
}

/** The Following page with its controls working on the data it is fed; `initialPicking` opens the cheer picker, `initialList` one of the head's two lists, `initialBlocking` Block's confirm on that follower. */
export function FollowingPage({
  data: initial,
  initialPicking = null,
  initialList = null,
  initialBlocking = null,
}: {
  data: FollowingData;
  initialPicking?: Picking | null;
  initialList?: ListKind | null;
  initialBlocking?: string | null;
}) {
  const { data, setData, open, closeOn, sheet } = useCheerPicker(initial, initialPicking);
  return (
    <FollowingLists
      data={data}
      account={SIGNED_IN}
      onCheer={open}
      sheet={sheet}
      onAccept={(id) => setData((d) => accept(d, id))}
      onDecline={(id) => setData((d) => decline(d, id))}
      onUnfollow={(id) => {
        setData((d) => unfollow(d, id));
        closeOn(id);
      }}
      onCancel={(id) => setData((d) => cancelRequest(d, id))}
      onRemove={(id) => setData((d) => removeFollower(d, id))}
      onBlock={(id) => setData((d) => block(d, id))}
      onUnblock={(id) => setData((d) => unblock(d, id))}
      initialList={initialList}
      initialBlocking={initialBlocking}
    />
  );
}
