import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { savedOrRefused } from "../../parts";
import { MyWeek } from "../../server/MyWeek";
import type { Refusal } from "../../server/week";
import { opening, type Asked } from "./opening";
import { dataOf, refusedLine, sentTransfers } from "./server";
import { TransfersPage, type View } from "./TransfersPage";
import { FAILED, WORDS } from "./words";

/**
 * Transfers on the server (spec/03, spec/12): the manager's own squad at what each sells for, everyone on sale
 * at today's price, and a confirm and its Undo stored. `asked` is who the address sells or buys.
 */
export function ServerTransfers({ asked, view, onView }: { asked: Asked; view: View; onView: (view: View) => void }) {
  const confirmTransfers = useMutation(api.squads.weekStore.confirmTransfers);
  const undoTransfers = useMutation(api.squads.weekStore.undoTransfers);
  return (
    <MyWeek page="transfers" hangul={WORDS.hangul}>
      {({ week, market, schedule, now, zone }) => {
        const data = dataOf(week, market, schedule, zone);
        const open = { ...REGION_SEASON, gameweek: week.gameweek };
        const answer = (did: "confirm" | "undo", run: () => Promise<unknown>) => savedOrRefused<Refusal>(run, (refusal) => refusedLine(refusal, did, zone), FAILED[did]);
        return (
          <TransfersPage
            {...data}
            {...opening(asked, data.squad)}
            view={view}
            onViewChange={onView}
            now={now}
            onConfirm={(transfers) => answer("confirm", () => confirmTransfers({ ...open, transfers: sentTransfers(transfers, week, market.picks) }))}
            onUndo={(id) => answer("undo", () => undoTransfers({ ...open, confirm: Number(id) }))}
          />
        );
      }}
    </MyWeek>
  );
}
