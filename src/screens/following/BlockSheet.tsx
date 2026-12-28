import { MainAction, Modal, SheetKeys } from "../../parts";
import type { Manager } from "./feed";
import { blockTitle, WORDS } from "./words";

/** Block asks first (spec/14): `Block Kiin Bean?`, what it does, then Back or Block. Remove asks nothing. */
export function BlockSheet({ follower, onBlock, onClose }: { follower: Manager; onBlock: () => void; onClose: () => void }) {
  return (
    <Modal kind="sheet" title={blockTitle(follower.team)} onClose={onClose}>
      <p>{WORDS.blockLine}</p>
      <SheetKeys onBack={onClose}>
        <MainAction sends onClick={onBlock}>{WORDS.block}</MainAction>
      </SheetKeys>
    </Modal>
  );
}
