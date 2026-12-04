import { Navigate, redirect, useParams } from "@tanstack/react-router";
import { useDevState } from "../../parts";
import { PATHS } from "../../paths";
import { ComparePage } from "./ComparePage";
import { COMPARE_PLAYERS, type ComparePlayer } from "./fixtures";

/** The first player Compare has lines for, by id; none for a bare /compare or a player it has no lines for. */
const firstPlayer = (id: string | undefined): ComparePlayer | undefined => Object.values(COMPARE_PLAYERS).find((p) => p.id === id);

/** Before Compare loads: with no player, it goes to Stats (spec/12, Compare). */
export function toStatsWithNoPlayer(playerId: string | undefined): void {
  if (!firstPlayer(playerId)) throw redirect({ to: PATHS.stats });
}

/** The route `/compare/$playerId`: him v the fixture's second player (`/compare/kkoma` is kkOma v Ryu). `?state=pick` opens the search, in dev. */
export function CompareScreen() {
  const { playerId } = useParams({ strict: false });
  const dev = useDevState({ pick: { right: null } });
  const left = firstPlayer(playerId);
  if (!left) return <Navigate to={PATHS.stats} replace />;
  return <ComparePage left={left} {...dev} />;
}
