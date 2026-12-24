import type { ReactNode } from "react";
import { cx, DOT, money, ArrowLink, NONE, oneDecimal, ordinal, pct, pointsOf, PriceMove, Tag } from "../../parts";
import { cardGo } from "../../paths";
import { isBench, markKey, PlayerPanel, ROLE_NAME } from "../../rift";
import type { PickPlayer } from "./fixtures";
import type { ViewProps } from "./format";
import { DOUBLE_CAPTAIN, slotOf } from "./model";
import { among, secondCaptainKey, WORDS } from "./words";

/**
 * The tapped player's card, as the approved picture: his crest, price and last move; news; form, owned
 * and season each with its rank, the group said once over the ranks; last 3 series; his keys. His series
 * are on his tile.
 */
export function PickCard({ state, player: p, dispatch }: Omit<ViewProps, "data"> & { player: PickPlayer }) {
  const slot = slotOf(state.draft, p.id);
  const role = slot === "flex" ? `${ROLE_NAME.flex}${DOT}${WORDS.plays} ${ROLE_NAME[p.role]}` : ROLE_NAME[p.role];
  const move = p.priceMove;
  const { stats } = p;
  return (
    <PlayerPanel
      name={p.name}
      team={p.team}
      meta={
        <>
          {[p.team, role, money(p.priceM)].join(DOT)} {move !== undefined && <PriceMove money={move} />}
        </>
      }
      onClose={() => dispatch({ type: "close" })}
    >
      {p.news && (
        <div className="pick-team__news">
          <Tag>{p.news.flag}</Tag> {p.news.note}
        </div>
      )}
      {stats && <p className="pick-team__among quiet">{among(stats.among)}</p>}
      <dl className="pick-team__rows">
        <Row k={WORDS.form} figure={stats && oneDecimal(stats.form)} rank={stats?.formRank} />
        <Row k={WORDS.owned} figure={stats && pct(stats.ownedPct)} rank={stats?.ownedRank} />
        <Row k={WORDS.season} figure={stats && pointsOf(stats.season)} rank={stats?.seasonRank} />
        <div className="pick-team__row">
          <dt className="pick-team__label">{WORDS.last3}</dt>
          <dd className="pick-team__last3 num">
            {stats ? stats.last3.map((points, i) => <b key={i}>{pointsOf(points)}</b>) : <b>{NONE}</b>}
          </dd>
        </div>
      </dl>
      <CardKeys state={state} player={p} starter={slot !== undefined && !isBench(slot)} dispatch={dispatch} />
    </PlayerPanel>
  );
}

/** A figure and its rank in its own column: `Form  19.3  1st`; `—` where there is none yet. */
function Row({ k, figure, rank }: { k: string; figure: string | null; rank?: number }) {
  return (
    <div className="pick-team__row">
      <dt className="pick-team__label">{k}</dt>
      <dd className="num">
        <b>{figure ?? NONE}</b>
        <span className="pick-team__rank quiet">{rank !== undefined && ordinal(rank)}</span>
      </dd>
    </div>
  );
}

/**
 * The card's keys: Make Captain, or `✓ Captain` as a state on the Captain (gold edge and words on
 * `--fill`, never filled); while Double Captain is on, every other starter's `Make 2nd Captain`, or
 * `✓ 2nd Captain` on the second Captain (spec/04); Full card ›. A swap needs no key: the players he
 * can swap with are lit on the board. The coach, and a bench player, have only Full card.
 */
function CardKeys({ state, player: p, starter, dispatch }: Omit<ViewProps, "data"> & { player: PickPlayer; starter: boolean }) {
  const full = <ArrowLink go={cardGo(p.id, p.role === "coach", "pickTeam")}>{WORDS.fullCard}</ArrowLink>;
  if (p.role === "coach" || !starter) return <div className="pick-team__keys">{full}</div>;
  const { captain, secondCaptain, buff } = state.draft;
  const captainOn = captain === p.id;
  const secondOn = secondCaptain === p.id;
  return (
    <div className="pick-team__keys">
      <MarkKey on={captainOn} onClick={() => dispatch({ type: "makeCaptain", id: p.id })}>
        {markKey("C", captainOn)}
      </MarkKey>
      {buff === DOUBLE_CAPTAIN && !captainOn && (
        <MarkKey on={secondOn} onClick={() => dispatch({ type: "makeSecondCaptain", id: p.id })}>
          {secondCaptainKey(secondOn)}
        </MarkKey>
      )}
      {full}
    </div>
  );
}

/** A Captain's key: pressed, and a state rather than an action, while he wears that C. */
function MarkKey({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={cx("pick-team__key key-outlined", on && "pick-team__key--on")} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}
