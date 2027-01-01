import { Empty, Modal, OutlinedKey } from "../../parts";
import type { FollowingData, Manager } from "./feed";
import { Who } from "./Who";
import { named, ofCap, WORDS } from "./words";

/** The two lists the head's counts open: who you follow, and who follows you. */
export type ListKind = "following" | "followers";

export interface ListActions {
  onUnfollow: (managerId: string) => void;
  /** Cancel on a request you sent that is still waiting. */
  onCancel: (managerId: string) => void;
  onRemove: (managerId: string) => void;
  onBlock: (managerId: string) => void;
  onUnblock: (managerId: string) => void;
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

/** The requests you sent that are still waiting, each with Cancel (spec/14); nothing with none. */
export function Waiting({ waiting, onCancel }: { waiting: Manager[]; onCancel: (managerId: string) => void }) {
  if (waiting.length === 0) return null;
  return (
    <section aria-label={WORDS.requested}>
      <h3 className="following__list-part">{WORDS.requested}</h3>
      {waiting.map((m) => (
        <Person key={m.id} manager={m}>
          <OutlinedKey small sends className="following__list-key" label={named(WORDS.cancel, m.team)} onClick={() => onCancel(m.id)}>
            {WORDS.cancel}
          </OutlinedKey>
        </Person>
      ))}
    </section>
  );
}

/**
 * An opened list (approved/following/, Not drawn; its facts are following.html's): Unfollow on a manager you follow;
 * Remove and Block on a follower, Block last and apart. Following says how many you may follow. Under those you follow,
 * once you've asked anyone who hasn't answered, those requests, each with Cancel (spec/14: they count towards the cap).
 * Under the followers, once you've blocked anyone, who you've blocked, each with Unblock (spec/14: a block can be undone).
 */
export function ListSheet({ kind, data, onUnfollow, onCancel, onRemove, onBlock, onUnblock, onClose }: { kind: ListKind; data: FollowingData; onClose: () => void } & ListActions) {
  if (kind === "following") {
    return (
      <Modal kind="sheet" title={WORDS.following} onClose={onClose}>
        <p className="following__list-count num">
          <b>{data.following.length}</b> {ofCap(data.followCap)}
        </p>
        {data.following.length === 0 && data.waiting.length === 0 && <Empty title={WORDS.followNoOne} />}
        {data.following.map((m) => (
          <Person key={m.id} manager={m}>
            <OutlinedKey small sends className="following__list-key" label={named(WORDS.unfollow, m.team)} onClick={() => onUnfollow(m.id)}>
              {WORDS.unfollow}
            </OutlinedKey>
          </Person>
        ))}
        <Waiting waiting={data.waiting} onCancel={onCancel} />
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
          <OutlinedKey small sends className="following__list-key" label={named(WORDS.remove, m.team)} onClick={() => onRemove(m.id)}>
            {WORDS.remove}
          </OutlinedKey>
          <span className="following__apart">
            <OutlinedKey small className="following__list-key" label={named(WORDS.block, m.team)} onClick={() => onBlock(m.id)}>
              {WORDS.block}
            </OutlinedKey>
          </span>
        </Person>
      ))}
      {data.blocked.length > 0 && (
        <section aria-label={WORDS.blocked}>
          <h3 className="following__list-part">{WORDS.blocked}</h3>
          {data.blocked.map((m) => (
            <Person key={m.id} manager={m}>
              <OutlinedKey small sends className="following__list-key" label={named(WORDS.unblock, m.team)} onClick={() => onUnblock(m.id)}>
                {WORDS.unblock}
              </OutlinedKey>
            </Person>
          ))}
        </section>
      )}
    </Modal>
  );
}
