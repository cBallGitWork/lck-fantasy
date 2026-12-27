import { Empty, Modal, OutlinedKey } from "../../parts";
import type { FollowingData, Manager } from "./rules";
import { Who } from "./Who";
import { named, ofCap, WORDS } from "./words";

/** The two lists the head's counts open: who you follow, and who follows you. */
export type ListKind = "following" | "followers";

export interface ListActions {
  onUnfollow: (managerId: string) => void;
  onRemove: (managerId: string) => void;
  onBlock: (managerId: string) => void;
}

/** One manager's row in an opened list: their team's name, then the list's keys. */
function Person({ manager, children }: { manager: Manager; children: React.ReactNode }) {
  return (
    <div className="following__person">
      <Who manager={manager} />
      <span className="following__acts">{children}</span>
    </div>
  );
}

/**
 * An opened list (approved/following/, Not drawn; its facts are following.html's): Unfollow on a manager you follow;
 * Remove and Block on a follower, Block last and apart. Following says how many you may follow.
 */
export function ListSheet({ kind, data, onUnfollow, onRemove, onBlock, onClose }: { kind: ListKind; data: FollowingData; onClose: () => void } & ListActions) {
  if (kind === "following") {
    return (
      <Modal kind="sheet" title={WORDS.following} onClose={onClose}>
        <p className="following__list-count num">
          <b>{data.following.length}</b> {ofCap(data.followCap)}
        </p>
        {data.following.length === 0 && <Empty title={WORDS.followNoOne} />}
        {data.following.map((m) => (
          <Person key={m.id} manager={m}>
            <OutlinedKey small className="following__list-key" label={named(WORDS.unfollow, m.teamName)} onClick={() => onUnfollow(m.id)}>
              {WORDS.unfollow}
            </OutlinedKey>
          </Person>
        ))}
      </Modal>
    );
  }
  return (
    <Modal kind="sheet" title={WORDS.followers} onClose={onClose}>
      <p className="following__list-count num">
        <b>{data.followers.length}</b>
      </p>
      {data.followers.map((m) => (
        <Person key={m.id} manager={m}>
          <OutlinedKey small className="following__list-key" label={named(WORDS.remove, m.teamName)} onClick={() => onRemove(m.id)}>
            {WORDS.remove}
          </OutlinedKey>
          <span className="following__apart">
            <OutlinedKey small className="following__list-key" label={named(WORDS.block, m.teamName)} onClick={() => onBlock(m.id)}>
              {WORDS.block}
            </OutlinedKey>
          </span>
        </Person>
      ))}
    </Modal>
  );
}
