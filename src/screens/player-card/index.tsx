import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { EVERYONE } from "../../fixtures/players";
import { ROSTERS } from "../../fixtures/rosters";
import { playerId, SIGNED_IN } from "../../fixtures/week3";
import { Empty, LinkGo, Modal, PageFrame, useAnnounce, useBackToOpener, useDevState } from "../../parts";
import { cardFrom, compareGo, PATHS, pickTeamSwapping, SCREEN_NAME, transfersSelling, type CardFrom } from "../../paths";
import { markNews, type Mark } from "../../rift";
import type { CardMark, CardTab, PlayerCardData } from "./card";
import { CARD_FROM_PICK_TEAM, CARD_FROM_POINTS, CARD_WITH_NEWS, MARK_AT_PICK_TEAM } from "./fixtures";
import { PlayerCard } from "./PlayerCard";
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
          <LinkGo go={{ to: PATHS.stats }}>{SCREEN_NAME.stats}</LinkGo>
        </Empty>
      </PageFrame>
    );
  return <PlayerCardPage openedFrom={openedFrom} {...dev} />;
}

/** Where the Pick Team keys go: Swap with bench to Pick Team with him tapped, Transfer out to Transfers with him sold (spec/12). */
export const cardKeysGo = (card: PlayerCardData) => {
  const id = playerId(card.name);
  return { swap: pickTeamSwapping(id), transferOut: transfersSelling(id) };
};

/** The full player card over the page that opened it (docs/design/approved/player-card/). */
export function PlayerCardPage({
  card = CARD_FROM_PICK_TEAM,
  initialTab = "History",
  openedFrom,
  initialMark = MARK_AT_PICK_TEAM,
}: {
  card?: PlayerCardData;
  initialTab?: CardTab;
  /** From Pick Team the card carries its keys; from Points, or any other page, only Compare (spec/12-pages.md:317). */
  openedFrom?: CardFrom;
  initialMark?: CardMark;
}) {
  const back = useBackToOpener();
  const navigate = useNavigate();
  const [mark, setMark] = useState<CardMark>(initialMark);
  const announce = useAnnounce();
  const goes = cardKeysGo(card);
  const actions =
    openedFrom === "pickTeam"
      ? {
          mark,
          onMark: (next: Mark) => {
            if (next !== mark) announce(markNews(card.name, next));
            setMark(next);
          },
          onSwap: () => void navigate({ href: goes.swap }),
          onTransferOut: () => void navigate({ href: goes.transferOut }),
        }
      : undefined;
  return (
    <PageFrame screen="player-card" account={SIGNED_IN}>
      <Modal kind="card" title={card.name} onClose={back}>
        <PlayerCard card={card} actions={actions} compare={compareGo(playerId(card.name))} initialTab={initialTab} />
      </Modal>
    </PageFrame>
  );
}
