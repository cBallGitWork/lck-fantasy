import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { EVERYONE } from "../../fixtures/players";
import { ROSTERS } from "../../fixtures/rosters";
import { MY_PLAYERS, playerId, SIGNED_IN } from "../../fixtures/week3";
import { Modal, NoSuchPage, PageFrame, PlayerName, useAnnounce, useBackToOpener, useDevState } from "../../parts";
import { cardFrom, compareGo, PATHS, pickTeamSwapping, SCREEN_NAME, transfersBuying, transfersSelling, type CardFrom } from "../../paths";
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
    return <NoSuchPage screen="player-card" account={SIGNED_IN} title={WORDS.noSuchPlayer} go={{ to: PATHS.stats }} word={SCREEN_NAME.stats} />;
  return <PlayerCardPage id={id} openedFrom={openedFrom} {...dev} />;
}

/** Where the keys go: Swap with bench to Pick Team with him tapped, Sell to Transfers with him sold (spec/12), Buy to
 *  Transfers on his role with him picked (Craig, 1 Dec 2026, on #585). */
export const cardKeysGo = (id: string) => ({ swap: pickTeamSwapping(id), transferOut: transfersSelling(id), transferIn: transfersBuying(id) });

/** Whether the signed-in manager's nine hold him, by id; until the backend feeds it, the made-up squad's. */
const isMine = (id: string) => [...MY_PLAYERS].some((name) => playerId(name) === id);

/** The full player card, a sheet over the page that opened it and the whole screen on a phone (docs/design/approved/player-card/). */
export function PlayerCardPage({
  card = CARD_FROM_PICK_TEAM,
  initialTab = "History",
  id = playerId(card.name),
  openedFrom,
  initialMark = MARK_AT_PICK_TEAM,
}: {
  card?: PlayerCardData;
  initialTab?: CardTab;
  /** The player the address names: `faker`. */
  id?: string;
  /** From Pick Team the card carries its keys; from Points only Compare (spec/12-pages.md:317); from any other page Sell for one
   *  of your nine, Buy for anyone else (Craig, 1 Dec 2026, on #585). */
  openedFrom?: CardFrom;
  initialMark?: CardMark;
}) {
  const back = useBackToOpener();
  const navigate = useNavigate();
  const [mark, setMark] = useState<CardMark>(initialMark);
  const announce = useAnnounce();
  const goes = cardKeysGo(id);
  const mine = isMine(id);
  const transfer =
    openedFrom === undefined ? { mine, onTransfer: () => void navigate({ href: mine ? goes.transferOut : goes.transferIn }) } : undefined;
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
      <Modal kind="full" title={`${card.team} ${card.name}`} name={<PlayerName team={card.team} name={card.name} />} onClose={back}>
        <PlayerCard card={card} actions={actions} transfer={transfer} compare={compareGo(playerId(card.name))} initialTab={initialTab} />
      </Modal>
    </PageFrame>
  );
}
