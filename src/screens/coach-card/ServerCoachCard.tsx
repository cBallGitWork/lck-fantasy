import { Loading, NoSuchPage, PageFrame } from "../../parts";
import { PATHS, SCREEN_NAME, type CardFrom } from "../../paths";
import { placeIn } from "../../server/card";
import { useCardReads } from "../../server/useCard";
import { CoachCardPage, litFor } from "./CoachCardPage";
import { coachCardOf } from "./server";
import { WORDS } from "./words";

/** The coach card on the server (#891): any priced coach's own, by his team's code, open to a visitor; an id naming
 *  no coach says so. */
export function ServerCoachCard({ id, from, onClose, onGo }: { id: string; from?: CardFrom; onClose: () => void; onGo: (href: string) => void }) {
  const read = useCardReads(id, true);
  if (read.state === "none") return <NoSuchPage screen="coach-card" account={read.account} title={WORDS.noSuchCoach} go={{ to: PATHS.stats }} word={SCREEN_NAME.stats} />;
  if (read.state === "loading") {
    return (
      <PageFrame screen="coach-card" active={litFor(from)} account={read.account}>
        <Loading />
      </PageFrame>
    );
  }
  return <CoachCardPage data={coachCardOf(read)} id={id} from={from} account={read.account} mine={placeIn(read.mine, read.pick).mine} onClose={onClose} onGo={onGo} />;
}
