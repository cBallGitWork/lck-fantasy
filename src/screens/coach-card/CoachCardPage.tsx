import { useState } from "react";
import { SIGNED_IN } from "../../fixtures/week3";
import { Modal, PageFrame } from "../../parts";
import { transfersSelling } from "../../paths";
import { CoachCard } from "./CoachCard";
import "./coach-card.css";
import type { CoachCardData, CoachFrom, CoachTab } from "./types";
import { cardTitle } from "./words";

/** The tab each opening starts on, as the picture draws it: History from Pick Team, This week from Points. */
export const FIRST_TAB: Record<CoachFrom, CoachTab> = { pickTeam: "History", points: "This week" };

/** Where Sell goes: Transfers with the coach sold. */
export const TRANSFER_OUT = transfersSelling("coach");

/** The coach card as a page: the card over the page that opened it, its tabs working on the data. */
export function CoachCardPage({
  data,
  from,
  initialTab = from ? FIRST_TAB[from] : "History",
  account = SIGNED_IN,
  onClose,
  onTransferOut,
}: {
  data: CoachCardData;
  /** The page that opened it, where its keys differ; none for any other page. */
  from?: CoachFrom;
  initialTab?: CoachTab;
  /** The top bar's team name; null signed out. */
  account?: string | null;
  onClose: () => void;
  onTransferOut?: () => void;
}) {
  const [tab, setTab] = useState<CoachTab>(initialTab);
  return (
    <PageFrame screen="coach-card" active={from} account={account}>
      <Modal kind="card" title={cardTitle(data.head.name)} onClose={onClose}>
        <CoachCard data={data} from={from} tab={tab} onTab={setTab} onTransferOut={onTransferOut} />
      </Modal>
    </PageFrame>
  );
}
