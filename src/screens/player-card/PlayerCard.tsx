import { useId, useState, type ReactNode } from "react";
import { beyondStrip, money, inOut, LinkGo, oneDecimal, ordinal, OutlinedKey, pct, placeOf, PlayerPhoto, PriceMove, SeriesStrip, TabPanel, Tabs, Tag } from "../../parts";
import type { Go } from "../../paths";
import { birthdayIn, NOW_WEEK } from "../../fixtures/weeks";
import { Cake, markKey, ROLE_NAME } from "../../rift";
import { CARD_TABS, type CardActions, type CardTab, type PlayerCardData } from "./card";
import { Champions } from "./Champions";
import { FixturesTab } from "./FixturesTab";
import { History } from "./History";
import { SeasonRail } from "./SeasonRail";
import { ThisWeek } from "./ThisWeek";
import { formPlace, ownedPlace, seasonPlace, transfersThisWeek, WORDS } from "./words";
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
 * the Pick Team keys (`actions`); from Points, only Compare.
 */
export function PlayerCard({
  card,
  actions,
  compare,
  initialTab,
}: {
  card: PlayerCardData;
  actions?: CardActions;
  compare: Go;
  initialTab: CardTab;
}) {
  const [tab, setTab] = useState(initialTab);
  const birthday = birthdayIn(card.name, NOW_WEEK);
  const tabsId = useId();
  return (
    <div className="player-card">
      {card.news !== undefined && <p className="player-card__news">! {card.news}</p>}
      {birthday && <p className="player-card__birthday">{WORDS.birthday}</p>}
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
            <Cake on={birthday} />
            <span className="player-card__hangul" lang="ko">
              {card.hangul}
            </span>
          </h1>
          <p className="player-card__quiet quiet">{card.legalName}</p>
        </div>
        <div className="player-card__side">
          <p className="player-card__hero">
            <b className="num">{card.season.points}</b>
            <span className="player-card__quiet quiet">{seasonPlace(placeOf(card.season.place, card.season.field))}</span>
          </p>
          <div className="player-card__actions">
            {actions && <PickTeamKeys actions={actions} />}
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
          <b className="player-card__figure num">{oneDecimal(card.form)}</b>
          {formPlace(ordinal(card.formPlace))}
        </span>
        <span className="player-card__quiet quiet">
          <b className="player-card__figure num">{pct(card.ownedPct)}</b>
          {ownedPlace(ordinal(card.ownedPlace))}
        </span>
        {card.transfers && <span className="player-card__quiet quiet">{transfersThisWeek(inOut(card.transfers.in, card.transfers.out))}</span>}
      </div>
      <div className="player-card__body">
        <div className="player-card__main">
          <SeriesStrip past={card.past} next={card.next} />
          <Tabs id={tabsId} tabs={CARD_TABS} chosen={tab} onChoose={setTab} label={WORDS.card} />
          <TabPanel id={tabsId} className="player-card__tab">
            {tabBody(tab, card)}
          </TabPanel>
        </div>
        <SeasonRail season={card.season} />
      </div>
    </div>
  );
}

/** ✓ Captain (or Make Captain), Swap with bench, Transfer out. */
function PickTeamKeys({ actions }: { actions: CardActions }) {
  return (
    <>
      <OutlinedKey onClick={() => actions.onMark("C")}>{markKey("C", actions.mark === "C")}</OutlinedKey>
      <OutlinedKey onClick={actions.onSwap}>{WORDS.swap}</OutlinedKey>
      <OutlinedKey onClick={actions.onTransferOut}>{WORDS.transferOut}</OutlinedKey>
    </>
  );
}
