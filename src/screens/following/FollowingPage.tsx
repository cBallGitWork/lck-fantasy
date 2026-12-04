import { useState } from "react";
import { BlockSheet } from "./BlockSheet";
import { accept, decline, removeFollower, unfollow, type FollowingData } from "./rules";
import { FollowingView } from "./FollowingView";
import { useCheerPicker, type Picking } from "./useCheerPicker";

/** The Following page with its controls working, from the data it is fed; `initialPicking` opens the cheer picker, `initialBlocking` Block's confirm on that follower. */
export function FollowingPage({
  data: initial,
  initialPicking = null,
  initialBlocking = null,
}: {
  data: FollowingData;
  initialPicking?: Picking | null;
  initialBlocking?: string | null;
}) {
  const { data, setData, open, closeOn, sheet } = useCheerPicker(initial, initialPicking);
  const [blocking, setBlocking] = useState<string | null>(initialBlocking);
  const blocked = blocking && data.followers.find((m) => m.id === blocking);
  return (
    <>
      <FollowingView
        data={data}
        onCheer={open}
        onAccept={(id) => setData((d) => accept(d, id))}
        onDecline={(id) => setData((d) => decline(d, id))}
        onUnfollow={(id) => {
          setData((d) => unfollow(d, id));
          closeOn(id);
        }}
        onRemove={(id) => setData((d) => removeFollower(d, id))}
        onBlock={setBlocking}
      />
      {sheet}
      {blocked && (
        <BlockSheet
          follower={blocked}
          onBlock={() => {
            setData((d) => removeFollower(d, blocked.id));
            setBlocking(null);
          }}
          onClose={() => setBlocking(null)}
        />
      )}
    </>
  );
}
