import { CaptainState, flexAs, FootPlayer, ArrowLink, money, NONE, ordinal, orNone, OutlinedKey, pct, pointsOf, pointsOrNone, ShortCard } from "../../parts";
import { cardGo } from "../../paths";
import { isBench, markKey, ROLE_NAME, secondCaptainKey } from "../../rift";
import type { PickPlayer, PickStats } from "./fixtures";
import type { ViewProps } from "./format";
import { DOUBLE_CAPTAIN, slotOf } from "./model";
import { among, WORDS } from "./words";

type CardProps = Omit<ViewProps, "data"> & { player: PickPlayer };

/**
 * The tapped player's short card (approved/pick-team/, What binds 9): his shirt, his team and name, role and price
 * with its last move; his news; owned and season each with its rank, the group said once over the ranks; his
 * last 3 series; then Captain as a state or its key, and his full card. His series are on his slot. `last3` is
 * his last 3 off the server.
 */
export function PlayerCard({ state, player: p, dispatch, last3: series }: CardProps & { last3?: PickStats["last3"] }) {
  const { stats, priceMove: move } = p;
  const last3 = series ?? stats?.last3 ?? [];
  const rank = (place: number | null | undefined) => (place == null ? undefined : ordinal(place));
  return (
    <div className="pick-team__card">
      <ShortCard
        team={p.team}
        id={p.id}
        name={p.name}
        role={slotOf(state.draft, p.id) === "flex" ? flexAs(ROLE_NAME.flex, ROLE_NAME[p.role]) : ROLE_NAME[p.role]}
        price={money(p.priceM)}
        move={move ? { up: move > 0, amount: money(Math.abs(move)) } : undefined}
        news={p.news}
        among={stats ? among(stats.among) : undefined}
        rows={[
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
export function PlayerFoot({ state, player: p, dispatch }: CardProps) {
  return (
    <FootPlayer team={p.team} name={p.name}>
      <CardKeys state={state} player={p} dispatch={dispatch} />
    </FootPlayer>
  );
}

/** Puts focus on the tapped player's own slot: his card, and the key pressed on it, go once he is let go of. */
const focusHisSlot = () => document.querySelector<HTMLElement>('.pick-team__stage [aria-pressed="true"]')?.focus({ preventScroll: true });

/**
 * Captain as a state on the Captain, never a key; `Make Captain` on every other starter; while Double Captain is on,
 * `2nd Captain` as the second's state and `Make 2nd Captain` on the rest (spec/04); then `Full card ›`. A swap is a
 * tap on one who carries the frame and the swap mark (spec/01); the phone's drawn `Swap` key waits for Craig's call
 * (docs/to-grill.md). Either Captain key lets go of him. The coach, and a bench player, have only Full card.
 */
function CardKeys({ state, player: p, dispatch }: CardProps) {
  const slot = slotOf(state.draft, p.id);
  const full = <ArrowLink go={cardGo(p.id, p.role === "coach", "pickTeam")}>{WORDS.fullCard}</ArrowLink>;
  if (p.role === "coach" || slot === undefined || isBench(slot)) return full;
  const { captain, secondCaptain, buff } = state.draft;
  const second = buff === DOUBLE_CAPTAIN;
  const mark = (type: "makeCaptain" | "makeSecondCaptain") => () => {
    focusHisSlot();
    dispatch({ type, id: p.id });
  };
  return (
    <>
      {captain === p.id ? (
        <CaptainState />
      ) : (
        <OutlinedKey className="pick-team__key" onClick={mark("makeCaptain")}>
          {markKey("C", false)}
        </OutlinedKey>
      )}
      {second && secondCaptain === p.id && <CaptainState word={secondCaptainKey(true)} />}
      {second && captain !== p.id && secondCaptain !== p.id && (
        <OutlinedKey className="pick-team__key" onClick={mark("makeSecondCaptain")}>
          {secondCaptainKey(false)}
        </OutlinedKey>
      )}
      {full}
    </>
  );
}
