import { useState } from "react";
import { SIGNED_IN } from "../../fixtures/week3";
import { PageFrame, useBackToOpener } from "../../parts";
import { cardGo } from "../../paths";
import { COMPARE_PLAYERS, FAKER, fixtureSecond, SEARCH_ROWS, type ComparePlayer, type SearchRow } from "./fixtures";
import { CompareSheet } from "./Head";
import { HeadToHead } from "./HeadToHead";
import { PickSecond } from "./PickSecond";

/**
 * Compare (docs/design/approved/compare/): two players side by side, a sheet over the card it
 * opened from. Change reopens the search; picking a player compares him; Close goes back to the
 * card it opened from, or, opened from a link, to the first player's. The made-up Faker v Chovy
 * until the backend feeds these props.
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
  const backToCard = useBackToOpener(cardGo(left.id, left.role === "coach"));
  const [second, setSecond] = useState(right);
  const byId = (id: string) => Object.values(players).find((p) => p.id === id);
  const [picked, setPicked] = useState(false);
  return (
    <PageFrame screen="compare" account={SIGNED_IN}>
      <CompareSheet left={left} right={second} backOnChange={picked} onChange={() => setSecond(null)} onClose={onClose ?? backToCard}>
        {second ? (
          <HeadToHead left={left} right={second} />
        ) : (
          <PickSecond
            first={left}
            rows={rows}
            canPick={(id) => byId(id) !== undefined}
            onPick={(id) => {
              const player = byId(id) ?? null;
              setSecond(player);
              setPicked(true);
              if (player) onPick?.(player);
            }}
          />
        )}
      </CompareSheet>
    </PageFrame>
  );
}
