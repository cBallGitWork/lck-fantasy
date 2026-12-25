import type { ReactNode } from "react";
import { beyondStrip, CaptainState, CardFixtures, CardHistory, FullCard, OutlinedKey, SwapIcon } from "../../parts";
import type { Go } from "../../paths";
import { markKey, ROLE_NAME } from "../../rift";
import type { CardActions, CardTab, CardTransfer, PlayerCardData } from "./card";
import { Champions } from "./Champions";
import { ThisWeek } from "./ThisWeek";
import { TAB_NAMES, TABS, WORDS } from "./words";
import "./player-card.css";

/** Each tab's content; a tab whose data hasn't come yet shows nothing. History lists every series; Fixtures starts after the strip's. */
function tabBody(tab: CardTab, card: PlayerCardData): ReactNode {
  switch (tab) {
    case "This week":
      return card.thisWeek && <ThisWeek week={card.thisWeek} />;
    case "Fixtures":
      return card.fixtures && <CardFixtures team={card.team} rows={beyondStrip(card.fixtures, card.next)} />;
    case "History":
      return card.history && <CardHistory kda history={card.history} />;
    case "Champions":
      return card.champions && <Champions rows={card.champions} />;
  }
}

/**
 * The full player card (docs/design/approved/player-card/). From Pick Team it carries the Pick Team keys (`actions`);
 * from Points, only Compare; from any other page, its transfer key (`transfer`).
 */
export function PlayerCard({
  card,
  actions,
  transfer,
  compare,
  initialTab,
}: {
  card: PlayerCardData;
  actions?: CardActions;
  transfer?: CardTransfer;
  compare: Go;
  initialTab: CardTab;
}) {
  const keys = (
    <>
      {actions && <PickTeamKeys actions={actions} />}
      {transfer && (
        <OutlinedKey quiet onClick={transfer.onTransfer}>
          {transfer.mine ? WORDS.transferOut : WORDS.transferIn}
        </OutlinedKey>
      )}
    </>
  );
  return (
    <FullCard
      card={card}
      role={ROLE_NAME[card.role]}
      keys={keys}
      compare={compare}
      label={WORDS.card}
      tabs={TABS}
      nameOf={(tab) => TAB_NAMES[tab]}
      initialTab={initialTab}
      body={(tab) => tabBody(tab, card)}
    />
  );
}

/** Captain as a state, never a key, on your Captain (Make Captain's key on anyone else), then Swap with bench and Sell, quiet keys. */
function PickTeamKeys({ actions }: { actions: CardActions }) {
  return (
    <>
      {actions.mark === "C" ? (
        <CaptainState className="full-card__state" />
      ) : (
        <OutlinedKey quiet onClick={() => actions.onMark("C")}>
          {markKey("C", false)}
        </OutlinedKey>
      )}
      <OutlinedKey quiet onClick={actions.onSwap}>
        <SwapIcon />
        <span>
          {WORDS.swap}
          <span className="player-card__wide">{WORDS.swapWide}</span>
        </span>
      </OutlinedKey>
      <OutlinedKey quiet onClick={actions.onTransferOut}>
        {WORDS.transferOut}
      </OutlinedKey>
    </>
  );
}
