import type { ReactNode } from "react";
import { firstClick, formatWon, NewsStrip, OutlinedKey, PlayerName, QuietMark, Warning } from "../../parts";
import { PlayerFigures, PlayerTable, type ListFilters, type SquadSlot, type WeeksAhead } from "../../rift";
import { factsOf, leaving, listRows } from "./list";
import { slotHolding, type Fixture, type ListPlayer, type Plan, type SquadPlayer } from "./plan";
import { Bank } from "./Money";
import { REPLACING, WORDS } from "./words";

/** The search field's id, so the page can lead to it. */
export const SEARCH_ID = "transfers-search";

/** The sold player over the list, his id, so the page can lead to his Put back. */
export const LEAVING_ID = "transfers-leaving";

/**
 * The player list, the right column (approved/transfers/, What binds 9 to 11 and 24): the shared table under `Replacing` or
 * `Players`. While someone is sold, him and his figures stand over it, so the two can be weighed, with his way back, and
 * what the next buy costs where it takes a hit. Your own stand in their place, greyed, with `× Sell`. A row opens his card under it.
 */
export function PlayerList({
  week,
  ahead,
  tool,
  squad,
  players,
  fixtures,
  teams,
  plan,
  filters,
  warned,
  bank,
  free,
  cost,
  refusedWhy,
  costs,
  over,
  onClose,
  onBack,
  tapped,
  cardOf,
  onFilters,
  onShow,
  onBuy,
  onSell,
}: {
  /** `Week 4`: the head of the week's opponents. */
  week: string;
  ahead?: WeeksAhead;
  tool?: ReactNode;
  squad: SquadPlayer[];
  players: ListPlayer[];
  fixtures: Record<string, Fixture[]>;
  teams: string[];
  plan: Plan;
  filters: ListFilters;
  /** Why a `+` was refused, on the row it was pressed on. */
  warned: { id: string; text: string } | null;
  bank: number | null;
  free: string | number;
  cost: string | number;
  /** Why each player can't be bought into the open slot, where he can't: said on his row before he is tried. */
  refusedWhy: (player: ListPlayer) => string | undefined;
  /** What the next buy costs, where it takes a hit. */
  costs?: string;
  /** Over the budget, by how much. */
  over?: string;
  /** Back to the squad, where the list stands over the page. */
  onClose: () => void;
  onBack: (slot: SquadSlot) => void;
  /** The tapped player: his row is framed and his card open under it. */
  tapped: string | null;
  cardOf: (player: ListPlayer) => ReactNode;
  onFilters: (filters: ListFilters) => void;
  onShow: (player: ListPlayer) => void;
  onBuy: (player: ListPlayer) => void;
  /** One of yours pressed out, from the slot he stands in. */
  onSell: (slot: SquadSlot) => void;
}) {
  const out = leaving(squad, plan);
  const holding = (p: ListPlayer) => slotHolding(squad, plan, p.id);
  return (
    <PlayerTable
      id="transfers-players"
      titleClass="transfers__players-title"
      title={
        <>
          {out ? REPLACING : WORDS.players}
          <button type="button" className="transfers__band-key key-bare" onClick={onClose}>
            {WORDS.close} <span aria-hidden="true">✕</span>
          </button>
        </>
      }
      said={
        <>
          {out && (
            <div className="transfers__leaving" id={LEAVING_ID}>
              <span className="transfers__leaving-who">
                <span className="transfers__leaving-name">
                  <PlayerName team={out.team} id={out.id} name={out.name} />
                  {out.news && <NewsStrip news={out.news} className="player-table__news" />}
                </span>
                <b className="num">{formatWon(out.priceWon)}</b>
                <PlayerFigures alone facts={factsOf(out)} series={fixtures} ahead={ahead} />
              </span>
              <OutlinedKey quiet className="transfers__put-back" onClick={firstClick(() => onBack(out.slot))}>
                <QuietMark mark="back" /> {WORDS.putBack}
              </OutlinedKey>
              {warned?.id === out.id && <Warning className="transfers__row-warned">{warned.text}</Warning>}
            </div>
          )}
          <p className="transfers__can-spend">
            <span>
              {WORDS.bank} <Bank bank={bank} />
            </span>
            <span>
              {WORDS.freeShort} <b className="num">{free}</b>
            </span>
            <span>
              {WORDS.cost} <b className="num">{cost}</b>
            </span>
          </p>
          {costs && (
            <Warning>
              {WORDS.noneFree} {costs}
            </Warning>
          )}
          {over && <Warning>{over}</Warning>}
        </>
      }
      week={week}
      ahead={ahead}
      tool={tool}
      rows={listRows(squad, plan, players, filters)}
      factsOf={factsOf}
      series={fixtures}
      teams={teams}
      filters={filters}
      onFilters={onFilters}
      searchId={SEARCH_ID}
      addWord={WORDS.buy}
      onAdd={onBuy}
      yours={{
        has: (p) => holding(p) !== undefined,
        word: WORDS.sell,
        onRemove: (p) => {
          const slot = holding(p);
          if (slot) onSell(slot);
        },
      }}
      opener={(p, className, inside) => (
        <button type="button" className={`${className} key-bare`} aria-expanded={tapped === p.id} onClick={() => onShow(p)}>
          {inside}
        </button>
      )}
      warnings={(p) => ({ tried: warned?.id === p.id ? warned.text : undefined, known: refusedWhy(p) })}
      dear={(p) => out !== undefined && bank !== null && p.priceWon > bank}
      shown={tapped}
      under={cardOf}
    />
  );
}
