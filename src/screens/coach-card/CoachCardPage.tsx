import { playerId, SIGNED_IN } from "../../fixtures/week3";
import { Modal, PageFrame, PlayerName } from "../../parts";
import { buyingFrom, transfersSelling } from "../../paths";
import { CoachCard } from "./CoachCard";
import type { CoachCardData, CoachFrom, CoachTab } from "./types";

/** The tab each opening starts on, as the picture draws it: History from Pick Team, This week from Points; from Pick your
 *  squad History, as from any other page. */
export const FIRST_TAB: Record<CoachFrom, CoachTab> = { pickTeam: "History", points: "This week", createTeam: "History" };

/** The top bar's item lit under the card: its opener's, where the bar has one; Pick your squad has none. */
export const litFor = (from?: CoachFrom) => (from === "createTeam" ? undefined : from);

/** Where Sell goes: Transfers with the coach sold. */
export const TRANSFER_OUT = transfersSelling("coach");

/** The coach card as a page: a sheet over the page that opened it, the whole screen on a phone. */
export function CoachCardPage({
  data,
  id = playerId(data.name),
  from,
  initialTab = from ? FIRST_TAB[from] : "History",
  account = SIGNED_IN,
  mine = false,
  onClose,
  onGo,
}: {
  data: CoachCardData;
  /** The coach the address names, where it isn't his name. */
  id?: string;
  /** From Points the card has only Compare; from Pick your squad Buy back to it (#1203); from any other page Sell for your
   *  coach, Buy for another, as the player card (#1068). */
  from?: CoachFrom;
  initialTab?: CoachTab;
  /** The top bar's team name; null signed out. */
  account?: string | null;
  /** In the manager's nine; from Pick Team he always is. */
  mine?: boolean;
  onClose: () => void;
  /** Where Sell or Buy goes; the route wires it. */
  onGo?: (href: string) => void;
}) {
  const sells = from === "pickTeam" || (from === undefined && mine);
  const transfer = from === "points" ? undefined : { mine: sells, onTransfer: () => onGo?.(sells ? TRANSFER_OUT : buyingFrom(id, from)) };
  return (
    <PageFrame screen="coach-card" active={litFor(from)} account={account}>
      <Modal kind="full" title={`${data.team} ${data.name}`} name={<PlayerName team={data.team} name={data.name} />} onClose={onClose}>
        <CoachCard data={data} id={id} transfer={transfer} initialTab={initialTab} />
      </Modal>
    </PageFrame>
  );
}
