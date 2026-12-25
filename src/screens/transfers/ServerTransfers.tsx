import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { savedOrRefused } from "../../parts";
import { CardSeries } from "../../server/CardSeries";
import { MyWeek } from "../../server/MyWeek";
import type { Refusal } from "../../server/week";
import { opening, type Asked } from "./opening";
import { dataOf, refusedLine, sentTransfers, type Asking } from "./server";
import { TransfersPage } from "./TransfersPage";
import { FAILED } from "./words";

/**
 * Transfers on the server (spec/03, spec/12): the manager's own squad at what each sells for, everyone on sale
 * at today's price, and a confirm, its Undo and a buff stored. `asked` is who the address sells or buys.
 */
export function ServerTransfers({ asked }: { asked: Asked }) {
  const confirmTransfers = useMutation(api.squads.weekStore.confirmTransfers);
  const undoTransfers = useMutation(api.squads.weekStore.undoTransfers);
  const playBuff = useMutation(api.squads.weekStore.playBuff);
  return (
    <MyWeek page="transfers">
      {({ week, market, schedule, stats, now, zone }) => {
        const data = dataOf(week, market, { schedule, stats }, zone);
        const open = { ...REGION_SEASON, gameweek: week.gameweek };
        const answer = (did: Asking, run: () => Promise<unknown>) => savedOrRefused<Refusal>(run, (refusal) => refusedLine(refusal, did, zone), FAILED[did]);
        return (
          <TransfersPage
            {...data}
            {...opening(asked, data.squad)}
            now={now}
            withSeries={(player, draw) => (
              <CardSeries key={player.id} id={player.id} coach={player.role === "coach"}>
                {draw}
              </CardSeries>
            )}
            onConfirm={(transfers) => answer("confirm", () => confirmTransfers({ ...open, transfers: sentTransfers(transfers, week, market.picks) }))}
            onUndo={(id) => answer("undo", () => undoTransfers({ ...open, confirm: Number(id) }))}
            onPlayBuff={(buff) => answer("play", () => playBuff({ ...open, buff }))}
          />
        );
      }}
    </MyWeek>
  );
}
