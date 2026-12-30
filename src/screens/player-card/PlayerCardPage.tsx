import { useNavigate } from "@tanstack/react-router";
import { MY_PLAYERS, playerId, SIGNED_IN } from "../../fixtures/week3";
import { Flag, Modal, PageFrame, PlayerName, useBackToOpener } from "../../parts";
import { buyingFrom, compareGo, pickTeamCaptaining, pickTeamSwapping, transfersSelling, type CardFrom } from "../../paths";
import type { CardMark, CardTab, PlayerCardData } from "./card";
import { CARD_FROM_PICK_TEAM, MARK_AT_PICK_TEAM } from "./fixtures";
import { PlayerCard } from "./PlayerCard";

/** Where the keys go: Make Captain to Pick Team with him Captain and unsaved (Craig, 28 Dec 2026, on #766), Swap with bench
 *  to Pick Team with him tapped, Sell to Transfers with him sold (spec/12), Buy to Transfers on his role with him picked
 *  (Craig, 1 Dec 2026, on #585), or from Pick your squad back there with him shown (#1203). */
export const cardKeysGo = (id: string, from?: CardFrom) => ({
  captain: pickTeamCaptaining(id),
  swap: pickTeamSwapping(id),
  transferOut: transfersSelling(id),
  transferIn: buyingFrom(id, from),
});

/** Whether the made-up squad's nine hold him, by id. */
const inMadeUpSquad = (id: string) => [...MY_PLAYERS].some((name) => playerId(name) === id);

/** The full player card, a sheet over the page that opened it and the whole screen on a phone (docs/design/approved/player-card/),
 *  its pinned top row his name and an LEC player's flag (spec/16, Flags). */
export function PlayerCardPage({
  card = CARD_FROM_PICK_TEAM,
  initialTab = "History",
  id = playerId(card.name),
  openedFrom,
  initialMark = MARK_AT_PICK_TEAM,
  second = false,
  account = SIGNED_IN,
  mine = inMadeUpSquad(id),
  starter = true,
  left = false,
}: {
  card?: PlayerCardData;
  initialTab?: CardTab;
  /** The player the address names: `faker`. */
  id?: string;
  /** From Pick Team the card carries its keys; from Points only Compare (spec/12-pages.md:317); from Pick your squad Buy, as its
   *  list holds only those not yet picked (#1203); from any other page Sell for one of your nine, Buy for anyone else (Craig,
   *  1 Dec 2026, on #585). */
  openedFrom?: CardFrom;
  /** The armband as the card opens; null for a player who isn't your Captain. */
  initialMark?: CardMark | null;
  /** Double Captain's second Captain, as the armband saved him (spec/04). */
  second?: boolean;
  /** The top bar's team name; null signed out. */
  account?: string | null;
  /** In the manager's nine. */
  mine?: boolean;
  /** In his starting five, so he can be Captain (spec/04). */
  starter?: boolean;
  /** Off sale, as he has left (#1157): no Buy, as there is nobody to buy (#1200). */
  left?: boolean;
}) {
  const back = useBackToOpener();
  const navigate = useNavigate();
  const goes = cardKeysGo(id, openedFrom);
  // From Pick your squad he is never one of your nine: a new split's nine is picked there, whoever the last one held.
  const sells = openedFrom === undefined && mine;
  const transfer =
    (openedFrom === undefined || openedFrom === "createTeam") && (sells || !left)
      ? { mine: sells, onTransfer: () => void navigate({ href: sells ? goes.transferOut : goes.transferIn }) }
      : undefined;
  const actions =
    openedFrom === "pickTeam"
      ? {
          starter,
          mark: initialMark ?? undefined,
          second,
          onMark: () => void navigate({ href: goes.captain }),
          onSwap: () => void navigate({ href: goes.swap }),
          onTransferOut: () => void navigate({ href: goes.transferOut }),
        }
      : undefined;
  return (
    <PageFrame screen="player-card" account={account}>
      <Modal kind="full" title={`${card.team} ${card.name}`} name={
          <>
            <PlayerName team={card.team} id={card.id} name={card.name} />
            {card.nationality !== undefined && <Flag country={card.nationality} className="short-card__flag" />}
          </>
        } onClose={back}>
        <PlayerCard card={card} actions={actions} transfer={transfer} compare={compareGo(id)} initialTab={initialTab} />
      </Modal>
    </PageFrame>
  );
}
