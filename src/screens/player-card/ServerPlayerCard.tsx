import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { Loading, NoSuchPage, PageFrame, useSignIn } from "../../parts";
import { PATHS, SCREEN_NAME, type CardFrom } from "../../paths";
import { placeIn } from "../../server/card";
import { useCardReads } from "../../server/useCard";
import { useWeekFigures } from "../../server/weekFigures";
import { PlayerCardPage } from "./PlayerCardPage";
import { armbandOf, captainWeekOf, playerCardOf } from "./server";
import { WORDS } from "./words";

/** The player card on the server (#891): any priced player's own, open to a visitor; an id naming nobody says so. */
export function ServerPlayerCard({ id, openedFrom }: { id: string; openedFrom?: CardFrom }) {
  const read = useCardReads(id, false);
  const { signedIn } = useSignIn();
  // Your own team in the week the card shows, for your Captain's line; `read.mine` is the week you pick next.
  const played = useQuery(api.gameweeks.myPoints.myWeekPoints, signedIn && read.state === "found" ? { ...REGION_SEASON, gameweek: read.schedule.gameweek } : "skip")?.week;
  const figures = useWeekFigures(played);
  if (read.state === "none") return <NoSuchPage screen="player-card" account={read.account} title={WORDS.noSuchPlayer} go={{ to: PATHS.stats }} word={SCREEN_NAME.stats} />;
  if (read.state === "loading") {
    return (
      <PageFrame screen="player-card" account={read.account}>
        <Loading />
      </PageFrame>
    );
  }
  const { mine, starter } = placeIn(read.mine, read.pick);
  const { captain, second } = armbandOf(read.mine?.armband, id);
  const captainWeek = played ? captainWeekOf(played, read.week, figures ?? null, read.pick) : undefined;
  return <PlayerCardPage card={playerCardOf(read, captainWeek)} id={id} openedFrom={openedFrom} account={read.account} mine={mine} starter={starter} left={read.pick.left === true} initialMark={captain ? "C" : null} second={second} />;
}
