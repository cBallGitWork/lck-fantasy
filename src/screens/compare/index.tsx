import { Navigate, redirect, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { SIGNED_IN } from "../../fixtures/week3";
import { PageFrame, useDevState } from "../../parts";
import { COMPARE_WITH_SEARCH, PATHS } from "../../paths";
import { CompareSheet, HeadToHead } from "./HeadToHead";
import { COMPARE_PLAYERS, FAKER, fixtureSecond, SEARCH_ROWS, type ComparePlayer, type SearchRow } from "./fixtures";
import { PickSecond } from "./PickSecond";

/**
 * Compare (docs/design/approved/compare/): two players side by side, a card over the card it
 * opened from. Change › reopens the search; picking a player compares him; ✕ goes back to the
 * first player's card. The made-up Faker v Chovy until the backend feeds these props.
 */
export function ComparePage({
  left = FAKER,
  right = fixtureSecond(left),
  players = COMPARE_PLAYERS,
  rows = SEARCH_ROWS,
  onClose,
  onPick,
}: {
  left?: ComparePlayer;
  /** The second player; null opens on the search. */
  right?: ComparePlayer | null;
  /** The players Compare has lines for, by name. */
  players?: Record<string, ComparePlayer>;
  rows?: readonly SearchRow[];
  onClose?: () => void;
  /** A second player was picked: the route keeps him in the address. */
  onPick?: (second: ComparePlayer) => void;
}) {
  const navigate = useNavigate();
  const [second, setSecond] = useState(right);
  const pick = (name: string) => {
    const picked = players[name];
    setSecond(picked ?? null);
    if (picked) onPick?.(picked);
  };
  const backToCard = () =>
    left.role === "coach"
      ? void navigate({ to: PATHS.coachCard, params: { coachId: left.id } })
      : void navigate({ to: PATHS.playerCard, params: { playerId: left.id } });
  return (
    <PageFrame screen="compare" active="pickTeam" account={SIGNED_IN}>
      <CompareSheet left={left} right={second} onChange={() => setSecond(null)} onClose={onClose ?? backToCard}>
        {second ? (
          <HeadToHead left={left} right={second} />
        ) : (
          <PickSecond first={left} rows={rows} canPick={(name) => name in players} onPick={pick} />
        )}
      </CompareSheet>
    </PageFrame>
  );
}

/** The first player Compare has lines for, by id; none for a bare /compare or a player it has no lines for. */
const firstPlayer = (id: string | undefined): ComparePlayer | undefined => Object.values(COMPARE_PLAYERS).find((p) => p.id === id);

/** Before Compare loads: with no player, it goes to Stats (spec/12, Compare). */
export function toStatsWithNoPlayer(playerId: string | undefined): void {
  if (!firstPlayer(playerId)) throw redirect({ to: PATHS.stats });
}

/**
 * The second player an address names (`?v=chovy`), so a reload, Back or a pasted link opens the same pair (spec/12, The pages);
 * else, or for one Compare can't set against `left` (himself, a coach against a player, one with no lines), the fixture's.
 * A stale or hand-typed address is the manager's, not an error, so it is unlogged.
 */
export function secondPlayer(left: ComparePlayer, id: unknown): ComparePlayer | null {
  const named = Object.values(COMPARE_PLAYERS).find((p) => p.id === id && p.id !== left.id && (p.role === "coach") === (left.role === "coach"));
  return named ?? fixtureSecond(left);
}

/** The route `/compare/$playerId`: him v the address's second player, else the fixture's (`/compare/kkoma` is kkOma v Ryu). `?state=pick` opens the search, in dev. */
export function CompareScreen() {
  const { playerId } = useParams({ strict: false });
  const search: Record<string, unknown> = useSearch({ strict: false });
  const navigate = useNavigate();
  const dev = useDevState({ pick: { right: null } });
  const left = firstPlayer(playerId);
  if (!left) return <Navigate to={PATHS.stats} replace />;
  const right = secondPlayer(left, search[COMPARE_WITH_SEARCH]);
  return (
    <ComparePage
      key={`${left.id} ${right?.id}`}
      left={left}
      right={right}
      onPick={(p) => void navigate({ to: PATHS.compare, params: { playerId: left.id }, search: { [COMPARE_WITH_SEARCH]: p.id }, replace: true })}
      {...dev}
    />
  );
}
