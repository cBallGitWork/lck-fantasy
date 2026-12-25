import { useId, useState, type ReactNode } from "react";
import type { Go } from "../../paths";
import { LinkGo } from "../controls/LinkGo";
import { TabPanel, Tabs } from "../controls/Tabs";
import { BirthdayBanner } from "../display/BirthdayBanner";
import { NewsStrip } from "../display/NewsStrip";
import { SeriesStrip } from "../display/SeriesStrip";
import { CardFigureRow, CardHeadline } from "../display/ShortCard";
import { Backdrop } from "../frame/Backdrop";
import { count, oneDecimal, ordinal, pct, pointsOf } from "../text/figures";
import { money } from "../text/money";
import { CARD_WORDS, HEADS } from "../words";
import "./FullCard.css";
import { SeasonLines } from "./SeasonLines";
import type { CardFacts } from "./types";

/**
 * The full card, a player's or a coach's (approved/player-card/ and approved/coach-card/): the short card's headline
 * with the season's points on the region's backdrop; the act row; then the series strip, the tabs and the open tab's
 * tables at the left, and at the right the rail, Form, Owned, the week's transfers and the Season's lines. On a phone
 * one column, the rail's rows and the Season above the tab row, the act row pinned to the foot. `keys` are what the
 * page that opened it lets you do, before Compare; `body` is a tab's own content.
 */
export function FullCard<T extends string>({
  card,
  role,
  keys,
  compare,
  label,
  tabs,
  nameOf,
  initialTab,
  body,
}: {
  card: CardFacts;
  /** `Mid`, `Coach`. */
  role: string;
  keys?: ReactNode;
  compare: Go;
  /** The tab list's name, for a reader. */
  label: string;
  tabs: readonly T[];
  nameOf: (tab: T) => string;
  initialTab: T;
  body: (tab: T) => ReactNode;
}) {
  const [tab, setTab] = useState(initialTab);
  const tabsId = useId();
  const { season, priceMove: move } = card;
  return (
    <div className="full-card">
      <BirthdayBanner name={card.name} />
      <header className="full-card__head">
        <CardHeadline
          team={card.team}
          name={card.name}
          role={role}
          price={money(card.priceM)}
          move={move ? { up: move > 0, amount: money(Math.abs(move)) } : undefined}
          full={{ legalName: card.legalName }}
        />
        <div className="full-card__hero">
          <Backdrop className="full-card__backdrop" />
          <p>
            <span className="full-card__label">{HEADS.season}</span>
            <b className="full-card__rank">{ordinal(season.place)}</b>
            <span className="full-card__group">{CARD_WORDS.among(season.field)}</span>
          </p>
          <b className="full-card__total num">{pointsOf(season.points)}</b>
        </div>
      </header>
      {card.news !== undefined && <NewsStrip news={{ flag: card.news, note: "" }} className="full-card__news" />}
      <div className="full-card__acts" role="group" aria-label={CARD_WORDS.acts}>
        {keys}
        <span className="full-card__compare">
          <LinkGo go={compare}>{CARD_WORDS.compare}</LinkGo>
        </span>
      </div>
      <div className="full-card__body">
        <div className="full-card__main">
          <div className="full-card__strip">
            <SeriesStrip past={card.past} next={card.next} />
          </div>
          <div className="full-card__tabs">
            <Tabs display closePhone id={tabsId} tabs={tabs} nameOf={nameOf} chosen={tab} onChoose={setTab} label={label} />
          </div>
          <TabPanel id={tabsId} className="full-card__tab">
            {body(tab)}
          </TabPanel>
        </div>
        <aside className="full-card__rail">
          <dl className="full-card__rows">
            <CardFigureRow tall label={HEADS.form} figure={oneDecimal(card.form)} rank={ordinal(card.formPlace)} />
            <CardFigureRow tall label={HEADS.owned} figure={pct(card.ownedPct)} rank={ordinal(card.ownedPlace)} />
            {card.transfers && (
              <div className="full-card__io">
                <dt>{CARD_WORDS.transfers}</dt>
                <dd>
                  {CARD_WORDS.transfersIn} <b className="num">{count(card.transfers.in)}</b>
                </dd>
                <dd>
                  {CARD_WORDS.transfersOut} <b className="num">{count(card.transfers.out)}</b>
                </dd>
              </div>
            )}
          </dl>
          <SeasonLines season={season} />
        </aside>
      </div>
    </div>
  );
}
