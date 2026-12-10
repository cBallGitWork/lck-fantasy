import { useBlocker } from "@tanstack/react-router";
import { LEAVE_WORDS } from "../words";
import { MainAction } from "./MainAction";
import { Modal } from "./Modal";
import { SheetKeys } from "./SheetKeys";

/** Whether a move from one address to another leaves the page: a new path does; a new query on the same page (`?swap=`) doesn't. */
export const leavesPage = (from: string, to: string) => from !== to;

/** "Leave without saving?": Stay keeps the page as it was, Leave goes on and drops what isn't saved. */
export function LeaveSheet({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  return (
    <Modal kind="sheet" title={LEAVE_WORDS.title} onClose={onStay}>
      <SheetKeys onBack={onStay} back={LEAVE_WORDS.stay}>
        <MainAction onClick={onLeave}>{LEAVE_WORDS.leave}</MainAction>
      </SheetKeys>
    </Modal>
  );
}

/**
 * Asks before a page with changes not saved is left (spec/12): a link or Back inside Flol opens the sheet; a reload
 * or a closed tab gets the browser's own question, as a browser allows no other.
 */
export function LeaveGuard({ unsaved }: { unsaved: boolean }) {
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) => unsaved && leavesPage(current.pathname, next.pathname),
    enableBeforeUnload: unsaved,
    withResolver: true,
  });
  return blocker.status === "blocked" ? <LeaveSheet onStay={blocker.reset} onLeave={blocker.proceed} /> : null;
}
