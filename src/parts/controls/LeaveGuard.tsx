import { useBlocker } from "@tanstack/react-router";
import { useHoldPage } from "../util/pageHeld";
import { LEAVE_WORDS } from "../words";
import { MainAction } from "./MainAction";
import { Modal } from "./Modal";
import { SheetKeys } from "./SheetKeys";

/** Whether a move from one address to another leaves the page: a new path does; a new query on the same page (`?swap=`) doesn't. */
export const leavesPage = (from: string, to: string) => from !== to;

/** Whether the guard stops a move: only with changes not saved, only off the page, and never a move the page let go itself. */
export const blocksMove = (unsaved: boolean, letGo: boolean, from: string, to: string) => unsaved && !letGo && leavesPage(from, to);

/** "Leave without saving?", over whatever sheet is open: Stay keeps the page as it was, Leave goes on and drops what isn't saved. */
export function LeaveSheet({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  return (
    <Modal kind="sheet" over title={LEAVE_WORDS.title} onClose={onStay}>
      <SheetKeys onBack={onStay} back={LEAVE_WORDS.stay}>
        <MainAction onClick={onLeave}>{LEAVE_WORDS.leave}</MainAction>
      </SheetKeys>
    </Modal>
  );
}

/**
 * Asks before a page with changes not saved is left (spec/12): a link or Back inside Flol opens the sheet; a reload
 * or a closed tab gets the browser's own question, as a browser allows no other. `letGo` is set by a page that has
 * already asked (Settings' Sign out), so the move it starts isn't asked about again before the page re-renders.
 * `backTaken`: Back shuts what stands over the page (`SideOver`), so it leaves nothing.
 */
export function LeaveGuard({ unsaved, letGo, backTaken = false }: { unsaved: boolean; letGo?: { current: boolean }; backTaken?: boolean }) {
  useHoldPage(unsaved);
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next, action }) => !(backTaken && action === "BACK") && blocksMove(unsaved, letGo?.current ?? false, current.pathname, next.pathname),
    enableBeforeUnload: unsaved,
    withResolver: true,
  });
  return blocker.status === "blocked" ? <LeaveSheet onStay={blocker.reset} onLeave={blocker.proceed} /> : null;
}
