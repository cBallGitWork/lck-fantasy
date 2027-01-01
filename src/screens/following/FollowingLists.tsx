import { useState, type ReactNode } from "react";
import type { PageFrame } from "../../parts";
import { BlockSheet } from "./BlockSheet";
import type { FollowingData } from "./feed";
import { FollowingView } from "./FollowingView";
import { ListSheet, type ListActions, type ListKind } from "./Lists";

interface FollowingListsProps extends ListActions {
  data: FollowingData;
  account: Parameters<typeof PageFrame>[0]["account"];
  onAccept: (managerId: string) => void;
  onDecline: (managerId: string) => void;
  onCheer?: (managerId: string) => void;
  /** The cheer picker, while it is open. */
  sheet?: ReactNode;
  initialList?: ListKind | null;
  initialBlocking?: string | null;
}

/** The Following page with its head's two lists and Block's confirm, each key passed on: `initialList` opens a list, `initialBlocking` Block's confirm on that follower. */
export function FollowingLists({ data, account, onAccept, onDecline, onCheer = () => {}, onUnfollow, onCancel, onRemove, onBlock, onUnblock, sheet, initialList = null, initialBlocking = null }: FollowingListsProps) {
  const [list, setList] = useState<ListKind | null>(initialList);
  const [blocking, setBlocking] = useState<string | null>(initialBlocking);
  const blocked = blocking && data.followers.find((m) => m.id === blocking);
  return (
    <>
      <FollowingView data={data} account={account} onCheer={onCheer} onAccept={onAccept} onDecline={onDecline} onCancel={onCancel} onList={setList} />
      {sheet}
      {/* Block's confirm stands in the list's place while it asks; Back returns to the list. */}
      {list && !blocked && <ListSheet kind={list} data={data} onUnfollow={onUnfollow} onCancel={onCancel} onRemove={onRemove} onBlock={setBlocking} onUnblock={onUnblock} onClose={() => setList(null)} />}
      {blocked && (
        <BlockSheet
          follower={blocked}
          onBlock={() => {
            onBlock(blocked.id);
            setBlocking(null);
          }}
          onClose={() => setBlocking(null)}
        />
      )}
    </>
  );
}
