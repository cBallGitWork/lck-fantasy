import { SIGNED_IN } from "../../fixtures/week3";
import { accept, decline, removeFollower, unfollow, type FollowingData } from "./rules";
import { FollowingLists } from "./FollowingLists";
import type { ListKind } from "./Lists";
import { useCheerPicker, type Picking } from "./useCheerPicker";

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
      onRemove={(id) => setData((d) => removeFollower(d, id))}
      onBlock={(id) => setData((d) => removeFollower(d, id))}
      initialList={initialList}
      initialBlocking={initialBlocking}
    />
  );
}
