import { useState } from "react";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { Modal, PageFrame } from "../../parts";
import { transfersSelling } from "../../paths";
import { CoachCard } from "./CoachCard";
import "./coach-card.css";
import type { CoachCardData, CoachFrom, CoachTab } from "./types";
import { cardTitle } from "./words";

/** The tab each opening starts on, as the picture draws it: History from Pick Team, This week from Points. */
export const FIRST_TAB: Record<CoachFrom, CoachTab> = { pickTeam: "History", points: "This week" };

/** Where Transfer out goes: Transfers with the coach sold. */
export const TRANSFER_OUT = transfersSelling("coach");

/** The coach card as a page: the card over the page that opened it, its tabs working on the data. */
export function CoachCardPage({
  data,
  from,
  initialTab = FIRST_TAB[from],
  onClose,
  onTransferOut,
}: {
  data: CoachCardData;
  from: CoachFrom;
  initialTab?: CoachTab;
  onClose: () => void;
  onTransferOut?: () => void;
}) {
  const [tab, setTab] = useState<CoachTab>(initialTab);
  return (
    <PageFrame screen="coach-card" active={from} account={SAMPLE_MANAGER.teamName}>
      <Modal kind="card" title={cardTitle(data.head.name)} onClose={onClose}>
        <CoachCard data={data} from={from} tab={tab} onTab={setTab} onTransferOut={onTransferOut} />
      </Modal>
    </PageFrame>
  );
}
