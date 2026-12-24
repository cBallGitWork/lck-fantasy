import { useId, useState, type ReactNode } from "react";
import { beyondStrip, BirthdayBanner, Cake, Hangul, money, inOut, LinkGo, oneDecimal, orNone, ordinal, OutlinedKey, pct, placeOf, PlayerPhoto, pointsOrNone, PriceMove, SeriesStrip, TabPanel, Tabs, Tag } from "../../parts";
import type { Go } from "../../paths";
import { markKey, ROLE_NAME } from "../../rift";
import type { CardActions, CardTab, CardTransfer, PlayerCardData } from "./card";
import { Champions } from "./Champions";
import { FixturesTab } from "./FixturesTab";
import { History } from "./History";
import { SeasonRail } from "./SeasonRail";
import { ThisWeek } from "./ThisWeek";
import { formPlace, ownedPlace, seasonPlace, TAB_NAMES, TABS, transfersThisWeek, WORDS } from "./words";
import "./player-card.css";


/** Each tab's content; a tab whose data hasn't come yet shows nothing. Fixtures and History start after the strip's series. */
function tabBody(tab: CardTab, card: PlayerCardData): ReactNode {
  switch (tab) {
    case "This week":
      return card.thisWeek && <ThisWeek week={card.thisWeek} />;
    case "Fixtures":
      return card.fixtures && <FixturesTab team={card.team} rows={beyondStrip(card.fixtures, card.next)} />;
    case "History":
      return card.history && <History history={card.history} shown={beyondStrip(card.history.rows, card.past)} />;
    case "Champions":
      return card.champions && <Champions rows={card.champions} />;
  }
}

/**
 * The full player card (docs/design/approved/player-card/): the lower third with the season's
 * points, the meta line, the series strip, the tabs and the Season panel. From Pick Team it carries
 * the Pick Team keys (`actions`); from Points, only Compare; from any other page, its transfer key (`transfer`).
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
  return (
    <div className="player-card">
      {card.news !== undefined && <p className="player-card__news">! {card.news}</p>}
      <BirthdayBanner name={card.name} />
      <header className="player-card__head">
        <span className="player-card__portrait">
          <PlayerPhoto photo={card.photo} name={card.name} team={card.team} crest="crestSheet" />
        </span>
        <div>
          <Tag>
            {ROLE_NAME[card.role]} · {card.team}
          </Tag>
          <h1 className="player-card__name">
            {card.name}
            <Cake name={card.name} />
            <Hangul className="player-card__hangul">{card.hangul}</Hangul>
          </h1>
          {card.legalName && <p className="player-card__quiet quiet">{card.legalName}</p>}
        </div>
        <div className="player-card__side">
          <p className="player-card__hero">
            <b className="num">{pointsOrNone(card.season.points)}</b>
            {card.season.place !== null && <span className="player-card__quiet quiet">{seasonPlace(placeOf(card.season.place, card.season.field))}</span>}
          </p>
          <div className="player-card__actions">
            {actions && <PickTeamKeys actions={actions} />}
            {transfer && <OutlinedKey onClick={transfer.onTransfer}>{transfer.mine ? WORDS.transferOut : WORDS.transferIn}</OutlinedKey>}
            <LinkGo go={compare}>{WORDS.compare}</LinkGo>
          </div>
        </div>
      </header>
      <div className="player-card__meta">
        <span className="player-card__quiet quiet">
          <b className="player-card__figure num">{money(card.priceM)}</b>
          {WORDS.price} <PriceMove money={card.priceMove} />
        </span>
        <span className="player-card__quiet quiet">
          <b className="player-card__figure num">{orNone(card.form, oneDecimal)}</b>
          {formPlace(card.formPlace === null ? null : ordinal(card.formPlace))}
        </span>
        <span className="player-card__quiet quiet">
          <b className="player-card__figure num">{orNone(card.ownedPct, pct)}</b>
          {ownedPlace(card.ownedPlace === null ? null : ordinal(card.ownedPlace))}
        </span>
        {card.transfers && <span className="player-card__quiet quiet">{transfersThisWeek(inOut(card.transfers.in, card.transfers.out))}</span>}
      </div>
      <div className="player-card__body table__words-narrow">
        <div className="player-card__main">
          <SeriesStrip past={card.past} next={card.next} />
          <Tabs closePhone id={tabsId} tabs={TABS} nameOf={(t) => TAB_NAMES[t]} chosen={tab} onChoose={setTab} label={WORDS.card} />
          <TabPanel id={tabsId} className="player-card__tab">
            {tabBody(tab, card)}
          </TabPanel>
        </div>
        <SeasonRail season={card.season} />
      </div>
    </div>
  );
}

/** ✓ Captain (or Make Captain), Swap with bench, Sell. */
function PickTeamKeys({ actions }: { actions: CardActions }) {
  return (
    <>
      {actions.starter && <OutlinedKey onClick={() => actions.onMark("C")}>{markKey("C", actions.mark === "C")}</OutlinedKey>}
      <OutlinedKey onClick={actions.onSwap}>{WORDS.swap}</OutlinedKey>
      <OutlinedKey onClick={actions.onTransferOut}>{WORDS.transferOut}</OutlinedKey>
    </>
  );
}
