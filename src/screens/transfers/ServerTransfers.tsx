import { useMutation } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { useZone } from "../../parts";
import { CardSeries } from "../../server/CardSeries";
import { useLogInToSave, type Saves } from "../../server/logInToSave";
import { MyWeek } from "../../server/MyWeek";
import { opening, type Asked } from "./opening";
import { dataOf, refusedLine, sentTransfers, type Asking } from "./server";
import { TransfersPage } from "./TransfersPage";
import { DONE, FAILED } from "./words";

type Store = typeof api.squads.weekStore;
/** Each of Transfers' saves, by what it does. */
type Runs = { confirm: (args: FunctionArgs<Store["confirmTransfers"]>) => Promise<unknown>; undo: (args: FunctionArgs<Store["undoTransfers"]>) => Promise<unknown>; play: (args: FunctionArgs<Store["playBuff"]>) => Promise<unknown> };

/** Transfers' saves, a confirm, its Undo and a buff, as a log-in waits for them; a refusal's times show in `zone`. */
export const transfersSaves = (runs: Runs, zone: string): Saves<Asking> => ({
  run: (kind, args) => (runs[kind] as (args: unknown) => Promise<unknown>)(args),
  lineOf: (refusal, kind) => refusedLine(refusal, kind, zone),
  failed: (kind) => FAILED[kind],
  done: (kind) => DONE[kind],
});

/**
 * Transfers on the server (spec/03, spec/12): the manager's own squad at what each sells for, everyone on sale
 * at today's price, and a confirm, its Undo and a buff stored. `asked` is who the address sells or buys.
 * A save made as the sign-in runs out opens Log in, and goes through once it is back (spec/12).
 */
export function ServerTransfers({ asked }: { asked: Asked }) {
  const confirm = useMutation(api.squads.weekStore.confirmTransfers);
  const undo = useMutation(api.squads.weekStore.undoTransfers);
  const play = useMutation(api.squads.weekStore.playBuff);
  const { save, kept, logIn } = useLogInToSave("transfers", transfersSaves({ confirm, undo, play }, useZone()));
  return (
    <>
      <MyWeek page="transfers">
        {({ week, market, schedule, stats, now, zone }) => {
          const data = dataOf(week, market, { schedule, stats }, zone);
          const open = { ...REGION_SEASON, gameweek: week.gameweek };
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
              onConfirm={(transfers) => save("confirm", { ...open, transfers: sentTransfers(transfers, week, market.picks) })}
              onUndo={(id) => save("undo", { ...open, confirm: Number(id) })}
              onPlayBuff={(buff) => save("play", { ...open, buff })}
              keptForLogIn={kept}
            />
          );
        }}
      </MyWeek>
      {logIn}
    </>
  );
}
