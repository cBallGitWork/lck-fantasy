import { Loading, NoSuchPage, PageFrame } from "../../parts";
import { PATHS, SCREEN_NAME, type CardFrom } from "../../paths";
import { placeIn } from "../../server/card";
import { useCardReads } from "../../server/useCard";
import { PlayerCardPage } from "./PlayerCardPage";
import { playerCardOf } from "./server";
import { WORDS } from "./words";

/** The player card on the server (#891): any priced player's own, open to a visitor; an id naming nobody says so. */
export function ServerPlayerCard({ id, openedFrom }: { id: string; openedFrom?: CardFrom }) {
  const read = useCardReads(id, false);
  if (read.state === "none") return <NoSuchPage screen="player-card" account={read.account} title={WORDS.noSuchPlayer} go={{ to: PATHS.stats }} word={SCREEN_NAME.stats} />;
  if (read.state === "loading") {
    return (
      <PageFrame screen="player-card" account={read.account}>
        <Loading />
      </PageFrame>
    );
  }
  const { mine, starter } = placeIn(read.mine, read.pick);
  const captain = read.mine?.armband.captain.toLowerCase() === id;
  return <PlayerCardPage card={playerCardOf(read)} id={id} openedFrom={openedFrom} account={read.account} mine={mine} starter={starter} initialMark={captain ? "C" : undefined} />;
}
