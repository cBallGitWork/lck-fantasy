import type { ReactNode } from "react";
import { CaptainState, CardFixtures, CardHistory, Empty, FullCard, OutlinedKey, SwapIcon } from "../../parts";
import type { Go } from "../../paths";
import { markKey, ROLE_NAME, secondCaptainKey } from "../../rift";
import type { CardActions, CardTab, CardTransfer, PlayerCardData } from "./card";
import { Champions } from "./Champions";
import { ThisWeek } from "./ThisWeek";
import { EMPTY_TAB, TAB_NAMES, TABS, WORDS } from "./words";
import "./player-card.css";

/** Each tab's content; none when there is nothing in it yet. */
function tabBody(tab: CardTab, card: PlayerCardData): ReactNode {
  switch (tab) {
    case "This week":
      return card.thisWeek && <ThisWeek week={card.thisWeek} />;
    case "Fixtures":
      // Every series to come, the strip's next three too (1440-fixtures.png), so none is left out.
      return card.fixtures && <CardFixtures fixtures={card.fixtures} />;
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
      body={(tab) => tabBody(tab, card) ?? <Empty title={EMPTY_TAB[tab]} />}
    />
  );
}

/** Captain as a state, never a key, on your Captain (Make Captain's key on any other starter, and beside 2nd Captain's
 *  state on Double Captain's second, as on Pick Team's card), then Swap with bench and Sell, quiet keys. */
function PickTeamKeys({ actions }: { actions: CardActions }) {
  return (
    <>
      {actions.mark === "C" ? (
        <CaptainState className="full-card__state" />
      ) : (
        actions.starter && (
          <OutlinedKey quiet onClick={() => actions.onMark("C")}>
            {markKey("C", false)}
          </OutlinedKey>
        )
      )}
      {actions.second && <CaptainState className="full-card__state" word={secondCaptainKey(true)} />}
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
