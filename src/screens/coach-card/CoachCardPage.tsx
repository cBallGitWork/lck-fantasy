import { SIGNED_IN } from "../../fixtures/week3";
import { Modal, PageFrame, PlayerName } from "../../parts";
import { transfersSelling } from "../../paths";
import { CoachCard } from "./CoachCard";
import type { CoachCardData, CoachFrom, CoachTab } from "./types";

/** The tab each opening starts on, as the picture draws it: History from Pick Team, This week from Points. */
export const FIRST_TAB: Record<CoachFrom, CoachTab> = { pickTeam: "History", points: "This week" };

/** Where Sell goes: Transfers with the coach sold. */
export const TRANSFER_OUT = transfersSelling("coach");

/** The coach card as a page: a sheet over the page that opened it, the whole screen on a phone. */
export function CoachCardPage({
  data,
  id,
  from,
  initialTab = from ? FIRST_TAB[from] : "History",
  account = SIGNED_IN,
  onClose,
  onTransferOut,
}: {
  data: CoachCardData;
  /** The coach the address names, where it isn't his name. */
  id?: string;
  /** The page that opened it, where its keys differ; none for any other page. */
  from?: CoachFrom;
  initialTab?: CoachTab;
  /** The top bar's team name; null signed out. */
  account?: string | null;
  onClose: () => void;
  onTransferOut?: () => void;
}) {
  return (
    <PageFrame screen="coach-card" active={from} account={account}>
      <Modal kind="full" title={`${data.team} ${data.name}`} name={<PlayerName team={data.team} name={data.name} />} onClose={onClose}>
        <CoachCard data={data} id={id} from={from} initialTab={initialTab} onTransferOut={onTransferOut} />
      </Modal>
    </PageFrame>
  );
}
