import { useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { Modal, PageFrame, useAnnounce } from "../../parts";
import { playerId } from "../../fixtures/competition";
import { compareGo, pickTeamSwapping, transfersSelling } from "../../paths";
import { markNews, type Mark } from "../../rift";
import type { CardMark, CardTab, PlayerCardData } from "./types";
import { CARD_FROM_PICK_TEAM, MARK_AT_PICK_TEAM } from "./fixtures";
import { PlayerCard } from "./PlayerCard";

/** Where the Pick Team keys go: Swap with bench to Pick Team with him tapped, Transfer out to Transfers with him sold (spec/12). */
export const cardKeysGo = (card: PlayerCardData) => {
  const id = playerId(card.name);
  return { swap: pickTeamSwapping(id), transferOut: transfersSelling(id) };
};

/** The full player card over the page that opened it (docs/design/approved/player-card/). */
export function PlayerCardPage({
  card = CARD_FROM_PICK_TEAM,
  initialTab = "History",
  openedFrom = "pickTeam",
  initialMark = MARK_AT_PICK_TEAM,
}: {
  card?: PlayerCardData;
  initialTab?: CardTab;
  /** From Pick Team the card carries its keys; from Points only Compare. */
  openedFrom?: "pickTeam" | "points";
  initialMark?: CardMark;
}) {
  const router = useRouter();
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
    <PageFrame screen="player-card" account={SAMPLE_MANAGER.teamName}>
      <Modal kind="card" title={card.name} onClose={() => router.history.back()}>
        <PlayerCard card={card} actions={actions} compare={compareGo(playerId(card.name))} initialTab={initialTab} />
      </Modal>
    </PageFrame>
  );
}
