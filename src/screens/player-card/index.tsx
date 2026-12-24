import { useParams, useSearch } from "@tanstack/react-router";
import { EVERYONE } from "../../fixtures/players";
import { ROSTERS } from "../../fixtures/rosters";
import { playerId, SIGNED_IN } from "../../fixtures/week3";
import { NoSuchPage, useDevState } from "../../parts";
import { cardFrom, PATHS, SCREEN_NAME } from "../../paths";
import { CARD_FROM_POINTS, CARD_WITH_NEWS } from "./fixtures";
import { PlayerCardPage } from "./PlayerCardPage";
import { ServerPlayerCard } from "./ServerPlayerCard";
import { WORDS } from "./words";

export { cardKeysGo, PlayerCardPage } from "./PlayerCardPage";

/** Every made-up player's id a page links to, from the rosters and the Stats list: `faker`. Coaches open the coach card. */
const PLAYER_IDS: ReadonlySet<string> = new Set([
  ...Object.values(ROSTERS).flatMap((roster) => roster.map(([name]) => playerId(name))),
  ...EVERYONE.filter((p) => p.role !== "coach").map((p) => playerId(p.name)),
]);

/**
 * The route: on a deployment, the player the address names, off the server (#891); without Convex, the pictures'
 * Faker on History for any player in the made-up list, its keys by the page that opened it (`?from=pickTeam`). An id
 * naming nobody says so, never another player's card (plate.md, States: Empty). `?state=week`, `fixtures` or
 * `champs` opens those pictures, in dev.
 */
export function PlayerCardScreen() {
  const { playerId: id = "" } = useParams({ strict: false });
  const openedFrom = cardFrom(useSearch({ strict: false }));
  const dev = useDevState<Parameters<typeof PlayerCardPage>[0]>({
    week: { card: CARD_FROM_POINTS, initialTab: "This week", openedFrom: "points" },
    fixtures: { card: CARD_WITH_NEWS, initialTab: "Fixtures" },
    champs: { initialTab: "Champions" },
  });
  if (dev === undefined && import.meta.env.VITE_CONVEX_URL) return <ServerPlayerCard id={id} openedFrom={openedFrom} />;
  if (!PLAYER_IDS.has(id))
    return <NoSuchPage screen="player-card" account={SIGNED_IN} title={WORDS.noSuchPlayer} go={{ to: PATHS.stats }} word={SCREEN_NAME.stats} />;
  return <PlayerCardPage id={id} openedFrom={openedFrom} {...dev} />;
}
