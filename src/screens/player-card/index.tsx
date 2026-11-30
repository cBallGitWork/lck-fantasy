import { useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { playerId, SIGNED_IN } from "../../fixtures/week3";
import { Modal, PageFrame, useAnnounce, useBackToOpener, useDevState } from "../../parts";
import { cardFrom, compareGo, pickTeamSwapping, transfersSelling, type CardFrom } from "../../paths";
import { markNews, type Mark } from "../../rift";
import type { CardMark, CardTab, PlayerCardData } from "./card";
import { CARD_FROM_PICK_TEAM, CARD_FROM_POINTS, CARD_WITH_NEWS, MARK_AT_PICK_TEAM } from "./fixtures";
import { PlayerCard } from "./PlayerCard";

/** The route: until the backend feeds it, the pictures' Faker on History, its keys by the page that opened it (`?from=pickTeam`). `?state=week`, `fixtures` or `champs` opens those pictures, in dev. */
export function PlayerCardScreen() {
  const openedFrom = cardFrom(useSearch({ strict: false }));
  const dev = useDevState<Parameters<typeof PlayerCardPage>[0]>({
    week: { card: CARD_FROM_POINTS, initialTab: "This week", openedFrom: "points" },
    fixtures: { card: CARD_WITH_NEWS, initialTab: "Fixtures" },
    champs: { initialTab: "Champions" },
  });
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
