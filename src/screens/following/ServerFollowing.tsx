import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { LoadingPage, useSignIn } from "../../parts";
// Before the page's own styles, as it loads the Rift's (tests/stylesOrder.test.ts).
import { useServerFollowing } from "./useServerFollowing";
import { FollowingLists } from "./FollowingLists";
import { useServerCheers } from "./useServerCheers";

/** Following on the server (spec/14): its lists, feed, and cheers and jeers, each key the server's own call. */
export function ServerFollowing() {
  const { teamName } = useSignIn();
  const data = useServerFollowing({ before: true });
  const picker = useServerCheers();

  const accept = useMutation(api.following.page.acceptRequest);
  const drop = useMutation(api.following.page.dropFollower);
  const unfollow = useMutation(api.following.page.stopFollowing);
  const block = useMutation(api.following.page.blockManager);
  const unblock = useMutation(api.following.page.unblockManager);

  if (!data) return <LoadingPage page="following" />;
  // A call refused, as when a request was withdrawn as you pressed Accept, reaches the page's error report; the lists are live, so they already show it.
  const asked = (call: (args: { entry: Id<"entries"> }) => Promise<null>) => (id: string) => void call({ entry: id as Id<"entries"> });
  return (
    <FollowingLists
      data={data}
      onCheer={picker.open}
      sheet={picker.sheetOn(data)}
      account={teamName ?? null}
      onAccept={asked(accept)}
      onDecline={asked(drop)}
      onUnfollow={asked(unfollow)}
      onCancel={asked(unfollow)}
      onRemove={asked(drop)}
      onBlock={asked(block)}
      onUnblock={asked(unblock)}
    />
  );
}
