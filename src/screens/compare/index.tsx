import { Navigate, redirect, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useDevState } from "../../parts";
import { COMPARE_WITH_SEARCH, compareGo, PATHS } from "../../paths";
import { COMPARE_PLAYERS, type ComparePlayer } from "./fixtures";
import { ComparePage } from "./ComparePage";
import { canFace } from "./rules";
import { ServerCompare } from "./ServerCompare";

/** The first player Compare has lines for, by id; none for a bare /compare or a player it has no lines for. */
const firstPlayer = (id: string | undefined): ComparePlayer | undefined => Object.values(COMPARE_PLAYERS).find((p) => p.id === id);

/** Before Compare loads: with no player, it goes to Stats (spec/12, Compare). On a deployment the page itself answers for
 *  an id nobody has. */
export function toStatsWithNoPlayer(playerId: string | undefined): void {
  if (playerId !== undefined && import.meta.env.VITE_CONVEX_URL) return;
  if (!firstPlayer(playerId)) throw redirect({ to: PATHS.stats });
}

/** The second player an address names (`?with=chovy`), if he can face `left`; none for another or none named. */
export function secondFromSearch(left: ComparePlayer, search: Record<string, unknown>): ComparePlayer | undefined {
  const id = search[COMPARE_WITH_SEARCH];
  return Object.values(COMPARE_PLAYERS).find((p) => p.id === id && canFace(left, p));
}

/**
 * The route `/compare/$playerId`: him v the player the address names (`/compare/faker?with=chovy`), kept there as he is
 * changed so a reload, Back or a pasted link opens the same pair (spec/12, The pages); with none named, the fixture's second
 * player (`/compare/kkoma` is kkOma v Ryu). On a deployment both come off the server, with none named the search (#894). `?state=pick` opens the search, in dev.
 * Keyed by the first player alone: only a pick changes the second in the address, and a sheet drawn afresh for that
 * would move focus to Close and drop a key pressed meanwhile.
 */
export function CompareScreen() {
  const { playerId } = useParams({ strict: false });
  const search: Record<string, unknown> = useSearch({ strict: false });
  const navigate = useNavigate();
  const dev = useDevState({ pick: { right: null } });
  const pick = (id: string) => (second: { id: string }) => void navigate({ ...compareGo(id), search: { [COMPARE_WITH_SEARCH]: second.id }, replace: true });
  if (dev === undefined && playerId !== undefined && import.meta.env.VITE_CONVEX_URL) {
    const second = search[COMPARE_WITH_SEARCH];
    return <ServerCompare key={playerId} id={playerId} secondId={typeof second === "string" ? second : undefined} onPick={pick(playerId)} />;
  }
  const left = firstPlayer(playerId);
  if (!left) return <Navigate to={PATHS.stats} replace />;
  const named = secondFromSearch(left, search);
  return (
    <ComparePage
      key={left.id}
      left={left}
      {...(named && { right: named })}
      {...dev}
      onPick={pick(left.id)}
    />
  );
}
