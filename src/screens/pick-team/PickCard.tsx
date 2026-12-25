import { CaptainState, flexAs, FootPlayer, ArrowLink, money, NONE, oneDecimal, ordinal, orNone, pct, pointsOf, pointsOrNone, ShortCard } from "../../parts";
import { cardGo } from "../../paths";
import { isBench, markKey, ROLE_NAME } from "../../rift";
import type { PickPlayer, PickStats } from "./fixtures";
import type { ViewProps } from "./format";
import { DOUBLE_CAPTAIN, slotOf } from "./model";
import { among, secondCaptainKey, WORDS } from "./words";

type CardProps = Omit<ViewProps, "data"> & { player: PickPlayer };

/**
 * The tapped player's short card (approved/pick-team/, What binds 9): his shirt, his team and name, role and price
 * with its last move; his news; form, owned and season each with its rank, the group said once over the ranks; his
 * last 3 series; then Captain as a state or its key, and his full card. His series are on his slot. `last3` is
 * his last 3 off the server.
 */
export function PickCard({ state, player: p, dispatch, last3: series }: CardProps & { last3?: PickStats["last3"] }) {
  const { stats, priceMove: move } = p;
  const last3 = series ?? stats?.last3 ?? [];
  const rank = (place: number | null | undefined) => (place == null ? undefined : ordinal(place));
  return (
    <div className="pick-team__card">
      <ShortCard
        team={p.team}
        name={p.name}
        role={slotOf(state.draft, p.id) === "flex" ? flexAs(ROLE_NAME.flex, ROLE_NAME[p.role]) : ROLE_NAME[p.role]}
        price={money(p.priceM)}
        move={move ? { up: move > 0, amount: money(Math.abs(move)) } : undefined}
        news={p.news}
        among={stats ? among(stats.among) : undefined}
        rows={[
          { label: WORDS.form, figure: orNone(stats?.form ?? null, oneDecimal), rank: rank(stats?.formRank) },
          { label: WORDS.owned, figure: orNone(stats?.ownedPct ?? null, pct), rank: rank(stats?.ownedRank) },
          { label: WORDS.season, figure: pointsOrNone(stats?.season), rank: rank(stats?.seasonRank) },
        ]}
        last={{ label: WORDS.last3, series: last3.length > 0 ? last3.map((one) => ({ opponent: one.opponent, points: pointsOf(one.points) })) : [{ points: NONE }] }}
      >
        <CardKeys state={state} player={p} dispatch={dispatch} />
      </ShortCard>
    </div>
  );
}

/** The phone's one row for the tapped player, in the foot of the window in place of his card (What binds 19). */
export function PickFoot({ state, player: p, dispatch }: CardProps) {
  return (
    <FootPlayer team={p.team} name={p.name}>
      <CardKeys state={state} player={p} dispatch={dispatch} />
    </FootPlayer>
  );
}

/**
 * Captain as a state on the Captain, never a key; `Make Captain` on every other starter; while Double Captain is on,
 * `2nd Captain` as the second's state and `Make 2nd Captain` on the rest (spec/04); then `Full card ›`. A swap is a
 * tap on one who carries the frame and the swap mark (spec/01); the phone's drawn `Swap` key waits for Craig's call
 * (docs/to-grill.md). The coach, and a bench player, have only Full card.
 */
function CardKeys({ state, player: p, dispatch }: CardProps) {
  const slot = slotOf(state.draft, p.id);
  const full = <ArrowLink go={cardGo(p.id, p.role === "coach", "pickTeam")}>{WORDS.fullCard}</ArrowLink>;
  if (p.role === "coach" || slot === undefined || isBench(slot)) return full;
  const { captain, secondCaptain, buff } = state.draft;
  const second = buff === DOUBLE_CAPTAIN;
  return (
    <>
      {captain === p.id ? (
        <CaptainState />
      ) : (
        <button type="button" className="pick-team__key key-outlined" onClick={() => dispatch({ type: "makeCaptain", id: p.id })}>
          {markKey("C", false)}
        </button>
      )}
      {second && secondCaptain === p.id && <CaptainState word={secondCaptainKey(true)} />}
      {second && captain !== p.id && secondCaptain !== p.id && (
        <button type="button" className="pick-team__key key-outlined" onClick={() => dispatch({ type: "makeSecondCaptain", id: p.id })}>
          {secondCaptainKey(false)}
        </button>
      )}
      {full}
    </>
  );
}
