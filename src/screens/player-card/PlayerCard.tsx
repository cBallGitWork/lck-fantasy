import { useId, useState, type ReactNode } from "react";
import { Backdrop, beyondStrip, BirthdayBanner, CaptainState, CardFigureRow, CardHeadline, count, LinkGo, money, NewsStrip, oneDecimal, ordinal, OutlinedKey, pct, pointsOf, SeriesStrip, SwapIcon, TabPanel, Tabs } from "../../parts";
import type { Go } from "../../paths";
import { markKey, ROLE_NAME } from "../../rift";
import type { CardActions, CardTab, CardTransfer, PlayerCardData } from "./card";
import { Champions } from "./Champions";
import { FixturesTab } from "./FixturesTab";
import { History } from "./History";
import { SeasonRail } from "./SeasonRail";
import { ThisWeek } from "./ThisWeek";
import { among, TAB_NAMES, TABS, WORDS } from "./words";
import "./player-card.css";

/** Each tab's content; a tab whose data hasn't come yet shows nothing. History lists every series; Fixtures starts after the strip's. */
function tabBody(tab: CardTab, card: PlayerCardData): ReactNode {
  switch (tab) {
    case "This week":
      return card.thisWeek && <ThisWeek week={card.thisWeek} />;
    case "Fixtures":
      return card.fixtures && <FixturesTab team={card.team} rows={beyondStrip(card.fixtures, card.next)} />;
    case "History":
      return card.history && <History history={card.history} />;
    case "Champions":
      return card.champions && <Champions rows={card.champions} />;
  }
}

/**
 * The full player card (docs/design/approved/player-card/): the short card's headline with the season's points on the
 * region's backdrop; the act row; then the series strip, the tabs and the open tab's tables at the left, and at the
 * right the rail, Form, Owned, the week's transfers and the Season's lines. On a phone one column, the rail's rows and
 * the Season above the tab row, the act row pinned to the foot. From Pick Team it carries the Pick Team keys
 * (`actions`); from Points, only Compare; from any other page, its transfer key (`transfer`).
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
  const [tab, setTab] = useState(initialTab);
  const tabsId = useId();
  const { season, priceMove: move } = card;
  return (
    <div className="player-card">
      <BirthdayBanner name={card.name} />
      <header className="player-card__head">
        <CardHeadline
          team={card.team}
          name={card.name}
          role={ROLE_NAME[card.role]}
          price={money(card.priceM)}
          move={move ? { up: move > 0, amount: money(Math.abs(move)) } : undefined}
          full={{ legalName: card.legalName }}
        />
        <div className="player-card__hero">
          <Backdrop className="player-card__backdrop" />
          <p>
            <span className="player-card__label">{WORDS.season}</span>
            <b className="player-card__rank">{ordinal(season.place)}</b>
            <span className="player-card__group">{among(season.field)}</span>
          </p>
          <b className="player-card__total num">{pointsOf(season.points)}</b>
        </div>
      </header>
      {card.news !== undefined && <NewsStrip news={{ flag: card.news, note: "" }} className="player-card__news" />}
      <div className="player-card__acts" role="group" aria-label={WORDS.acts}>
        {actions && <PickTeamKeys actions={actions} />}
        {transfer && (
          <OutlinedKey quiet onClick={transfer.onTransfer}>
            {transfer.mine ? WORDS.transferOut : WORDS.transferIn}
          </OutlinedKey>
        )}
        <span className="player-card__compare">
          <LinkGo go={compare}>{WORDS.compare}</LinkGo>
        </span>
      </div>
      <div className="player-card__body">
        <div className="player-card__main">
          <div className="player-card__strip">
            <SeriesStrip past={card.past} next={card.next} heads={WORDS.stripHeads} />
          </div>
          <div className="player-card__tabs">
            <Tabs display closePhone id={tabsId} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={tab} onChoose={setTab} label={WORDS.card} />
          </div>
          <TabPanel id={tabsId} className="player-card__tab">
            {tabBody(tab, card)}
          </TabPanel>
        </div>
        <aside className="player-card__rail">
          <dl className="player-card__rows">
            <CardFigureRow tall label={WORDS.form} figure={oneDecimal(card.form)} rank={ordinal(card.formPlace)} />
            <CardFigureRow tall label={WORDS.owned} figure={pct(card.ownedPct)} rank={ordinal(card.ownedPlace)} />
            {card.transfers && (
              <div className="player-card__io">
                <dt>{WORDS.transfers}</dt>
                <dd>
                  {WORDS.transfersIn} <b className="num">{count(card.transfers.in)}</b>
                </dd>
                <dd>
                  {WORDS.transfersOut} <b className="num">{count(card.transfers.out)}</b>
                </dd>
              </div>
            )}
          </dl>
          <SeasonRail season={season} />
        </aside>
      </div>
    </div>
  );
}

/** Captain as a state, never a key, on your Captain (Make Captain's key on anyone else), then Swap with bench and Sell, quiet keys. */
function PickTeamKeys({ actions }: { actions: CardActions }) {
  return (
    <>
      {actions.mark === "C" ? (
        <CaptainState className="player-card__state" />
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
