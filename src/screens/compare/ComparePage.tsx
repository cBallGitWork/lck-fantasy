import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { SIGNED_IN } from "../../fixtures/week3";
import { PageFrame } from "../../parts";
import { PATHS } from "../../paths";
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
  /** The second player picked, for the route to keep in the address. */
  onPick?: (second: ComparePlayer) => void;
}) {
  const navigate = useNavigate();
  const [second, setSecond] = useState(right);
  const backToCard = () =>
    left.role === "coach"
      ? void navigate({ to: PATHS.coachCard, params: { coachId: left.id } })
      : void navigate({ to: PATHS.playerCard, params: { playerId: left.id } });
  return (
    <PageFrame screen="compare" account={SIGNED_IN}>
      <CompareSheet left={left} right={second} onChange={() => setSecond(null)} onClose={onClose ?? backToCard}>
        {second ? (
          <HeadToHead left={left} right={second} />
        ) : (
          <PickSecond
            first={left}
            rows={rows}
            canPick={(name) => name in players}
            onPick={(name) => {
              const picked = players[name] ?? null;
              setSecond(picked);
              if (picked) onPick?.(picked);
            }}
          />
        )}
      </CompareSheet>
    </PageFrame>
  );
}
