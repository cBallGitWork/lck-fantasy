import { useId, type ReactNode } from "react";
import type { Go } from "../../paths";
import { ArrowLink } from "../controls/ArrowLink";
import { TabPanel, Tabs } from "../controls/Tabs";
import { BirthdayBanner } from "../display/BirthdayBanner";
import { NewsStrip } from "../display/NewsStrip";
import { SeriesStrip } from "../display/SeriesStrip";
import { CardFigureRow, CardHeadline } from "../display/ShortCard";
import { Backdrop } from "../frame/Backdrop";
import { useAddressTab } from "../util/addressTab";
import { cx } from "../util/cx";
import { count, ordinal, orNone, pct, pointsOrNone } from "../text/figures";
import { money } from "../text/money";
import { CARD_WORDS, HEADS } from "../words";
import "./FullCard.css";
import { SeasonLines } from "./SeasonLines";
import type { CardFacts, Place } from "./types";

/** `2nd`; nothing before he has the figure. */
const rankOf = (place: Place) => (place === null ? undefined : ordinal(place));

/**
 * The full card, a player's or a coach's (approved/player-card/ and approved/coach-card/): the short card's headline
 * with the season's points on the region's backdrop; the act row; then the series strip, the tabs and the open tab's
 * tables at the left, and at the right the rail, Owned, the week's transfers and the Season's lines. On a phone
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
  const [tab, setTab] = useAddressTab(tabs, initialTab);
  const tabsId = useId();
  const { season, priceMove: move } = card;
  return (
    <div className="full-card">
      <BirthdayBanner id={card.id} name={card.name} />
      <header className="full-card__head">
        <CardHeadline
          team={card.team}
          id={card.id}
          name={card.name}
          role={role}
          price={orNone(card.priceM, money)}
          move={move ? { up: move > 0, amount: money(Math.abs(move)) } : undefined}
          full={{ legalName: card.legalName, nationality: card.nationality }}
        />
        <div className="full-card__hero">
          <Backdrop className="full-card__backdrop" />
          <p>
            <span className="full-card__label caps-label">{HEADS.season}</span>
            {season.place !== null && (
              <>
                <b className="full-card__rank">{ordinal(season.place)}</b>
                <span className="full-card__group">{CARD_WORDS.among(season.field)}</span>
              </>
            )}
          </p>
          <b className={cx("full-card__total display-face num", (season.points ?? null) === null && "full-card__total--none")}>{pointsOrNone(season.points)}</b>
        </div>
      </header>
      {card.news !== undefined && <NewsStrip news={{ flag: card.news, note: "" }} className="full-card__news" />}
      <div className="full-card__acts" role="group" aria-label={CARD_WORDS.acts}>
        {keys}
        <span className="full-card__compare">
          <ArrowLink go={compare}>{CARD_WORDS.compare}</ArrowLink>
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
            <CardFigureRow tall label={HEADS.owned} figure={orNone(card.ownedPct, pct)} rank={rankOf(card.ownedPlace)} />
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
