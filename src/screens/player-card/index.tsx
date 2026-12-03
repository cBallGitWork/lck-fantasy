import { useParams, useSearch } from "@tanstack/react-router";
import { EVERYONE } from "../../fixtures/players";
import { ROSTERS } from "../../fixtures/rosters";
import { playerId, SIGNED_IN } from "../../fixtures/week3";
import { ArrowLink, Empty, PageFrame, useDevState } from "../../parts";
import { cardFrom, PATHS, SCREEN_NAME } from "../../paths";
import { CARD_FROM_POINTS, CARD_WITH_NEWS } from "./fixtures";
import { PlayerCardPage } from "./PlayerCardPage";
import { WORDS } from "./words";

/** Every made-up player's id a page links to, from the rosters and the Stats list: `faker`. Coaches open the coach card. */
const PLAYER_IDS: ReadonlySet<string> = new Set([
  ...Object.values(ROSTERS).flatMap((roster) => roster.map(([name]) => playerId(name))),
  ...EVERYONE.filter((p) => p.role !== "coach").map((p) => playerId(p.name)),
]);

/**
 * The route: until the backend feeds it, the pictures' Faker on History, its keys by the page that opened it (`?from=pickTeam`), for any
 * player in the made-up list; an id naming nobody says so, never another player's card (plate.md, States: Empty). `?state=week`,
 * `fixtures` or `champs` opens those pictures, in dev.
 */
export function PlayerCardScreen() {
  const { playerId: id = "" } = useParams({ strict: false });
  const openedFrom = cardFrom(useSearch({ strict: false }));
  const dev = useDevState<Parameters<typeof PlayerCardPage>[0]>({
    week: { card: CARD_FROM_POINTS, initialTab: "This week", openedFrom: "points" },
    fixtures: { card: CARD_WITH_NEWS, initialTab: "Fixtures" },
    champs: { initialTab: "Champions" },
  });
  if (!PLAYER_IDS.has(id))
    return (
      <PageFrame screen="player-card" account={SIGNED_IN}>
        <Empty title={WORDS.noSuchPlayer}>
          <ArrowLink go={{ to: PATHS.stats }}>{SCREEN_NAME.stats}</ArrowLink>
        </Empty>
      </PageFrame>
    );
  return <PlayerCardPage id={id} openedFrom={openedFrom} {...dev} />;
}
