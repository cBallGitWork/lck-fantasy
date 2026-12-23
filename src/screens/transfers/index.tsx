import { useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { browserZone, rememberedView, rememberView, timeIn, useDevState, VIEW_KEYS } from "../../parts";
import { BUY_SEARCH, SELL_SEARCH } from "../../paths";
import { previewNow } from "../../fixtures/weeks";
import { SQUAD_SLOTS } from "../../rift";
import { TRANSFERS_NOW } from "./fixtures";
import { confirmTransfers, type Confirm } from "./confirm";
import { EMPTY_PLAN, remove, type SquadPlayer, type TransferRules } from "./plan";
import { TRANSFER_VIEWS, TransfersPage, type TransfersPageProps, type View } from "./TransfersPage";

/** Transfers keeps its own view, apart from the one Pick Team, Points and Perfect game share (spec/12). */
const keepView = (view: View) => rememberView(VIEW_KEYS.transfers, view);

/** What a confirm changes: the nine, the bank and free transfers, and the week's confirms. */
type Week = { squad: SquadPlayer[]; rules: TransferRules; confirms: Confirm[] };

/**
 * Transfers, on the preview's made-up week until the backend feeds its props. A confirm changes the squad
 * and heads Confirmed · Week 4 until a reload; its clock is the preview's, running on; Undo puts back the week before it. `?sell=coach` opens
 * with that slot sold, as the coach card's Sell does; `?sell=faker` with that player's slot sold, as the player card's; `?buy=chovy` with nothing sold,
 * his card shown and the list on his role, as the player card's Buy. `?state=confirm` opens the confirm sheet and `?state=loading` the locked hour after a deadline, in dev.
 */
export function TransfersScreen() {
  const dev = useDevState({ confirm: { reviewing: true }, loading: { loading: true } });
  const search: Record<string, unknown> = useSearch({ strict: false });
  const { squad, rules, confirms } = TRANSFERS_NOW;
  const sell = search[SELL_SEARCH];
  const selling = SQUAD_SLOTS.find((slot) => slot === sell) ?? squad.find((p) => p.id === sell)?.slot;
  const [week, setWeek] = useState<Week>({ squad, rules, confirms });
  /** The week before each confirm made here, by its id. */
  const [before, setBefore] = useState<Record<string, Week>>({});

  const onConfirm: TransfersPageProps["onConfirm"] = (transfers, lineup) => {
    const after = confirmTransfers(week.squad, TRANSFERS_NOW.players, week.rules, transfers, lineup);
    const at = new Date().toISOString();
    const confirm: Confirm = { id: `c${week.confirms.length + 1}`, at, ...timeIn(at, browserZone()), moves: after.moves, hit: after.hit };
    setBefore({ ...before, [confirm.id]: week });
    setWeek({ squad: after.squad, rules: after.rules, confirms: [confirm, ...week.confirms] });
  };
  const onUndo = (id: string) => {
    const prior = before[id];
    if (prior) setWeek(prior);
  };

  const buy = search[BUY_SEARCH];
  const picked = typeof buy === "string" && !squad.some((p) => p.id === buy) ? buy : undefined;
  const initialPlan = selling ? remove(squad, EMPTY_PLAN, selling).plan : picked ? EMPTY_PLAN : TRANSFERS_NOW.initialPlan;
  return (
    <TransfersPage
      {...TRANSFERS_NOW}
      {...week}
      initialPlan={initialPlan}
      picked={picked}
      view={rememberedView(VIEW_KEYS.transfers, TRANSFER_VIEWS)}
      onViewChange={keepView}
      now={previewNow}
      {...dev}
      onConfirm={onConfirm}
      onUndo={onUndo}
    />
  );
}
