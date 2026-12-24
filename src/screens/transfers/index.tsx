import { useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { browserZone, NeedsTeam, rememberedView, rememberView, timeIn, useDevState, VIEW_KEYS } from "../../parts";
import { BUY_SEARCH, SELL_SEARCH } from "../../paths";
import { previewNow } from "../../fixtures/weeks";
import { TRANSFERS_NOW } from "./fixtures";
import { confirmTransfers, type Confirm } from "./confirm";
import { opening, type Asked } from "./opening";
import type { SquadPlayer, TransferRules } from "./rules";
import { ServerTransfers } from "./ServerTransfers";
import { TRANSFER_VIEWS, TransfersPage, type Shut, type TransfersPageProps, type View } from "./TransfersPage";
import { WORDS } from "./words";

/** Transfers keeps its own view, apart from the one Pick Team, Points and Perfect game share (spec/12). */
const keepView = (view: View) => rememberView(VIEW_KEYS.transfers, view);

/**
 * Transfers (docs/design/approved/transfers/): the manager's own squad from the server, for anyone with one, and
 * the made-up one without Convex. The address can open it with a player sold or shown to buy (opening.ts).
 */
export function TransfersScreen() {
  const search: Record<string, unknown> = useSearch({ strict: false });
  const asked = { sell: search[SELL_SEARCH], buy: search[BUY_SEARCH] };
  if (!import.meta.env.VITE_CONVEX_URL) return <MadeUpTransfers asked={asked} />;
  return (
    <NeedsTeam page="transfers">
      <ServerTransfers asked={asked} view={rememberedView(VIEW_KEYS.transfers, TRANSFER_VIEWS)} onView={keepView} />
    </NeedsTeam>
  );
}

/** What a confirm changes: the nine, the bank and free transfers, and the week's confirms. */
type Week = { squad: SquadPlayer[]; rules: TransferRules; confirms: Confirm[] };

/** The locked hour after a deadline, for the dev state. */
const LOADING: Shut = { why: WORDS.loading, until: null };

/**
 * Without Convex: the made-up week. A confirm changes the squad and heads Confirmed · Week 4 until a reload; its
 * clock is the preview's, running on; Undo puts back the week before it. `?state=confirm` opens the confirm sheet
 * and `?state=loading` the locked hour after a deadline, in dev.
 */
function MadeUpTransfers({ asked }: { asked: Asked }) {
  const dev = useDevState({ confirm: { reviewing: true }, loading: { shut: LOADING } });
  const { squad, rules, confirms } = TRANSFERS_NOW;
  const [week, setWeek] = useState<Week>({ squad, rules, confirms });
  /** The week before each confirm made here, by its id. */
  const [before, setBefore] = useState<Record<string, Week>>({});

  const onConfirm: TransfersPageProps["onConfirm"] = async (transfers, lineup) => {
    const after = confirmTransfers(week.squad, TRANSFERS_NOW.players, week.rules, transfers, lineup);
    const at = new Date().toISOString();
    const confirm: Confirm = { id: `c${week.confirms.length + 1}`, at, ...timeIn(at, browserZone()), moves: after.moves, hit: after.hit };
    setBefore({ ...before, [confirm.id]: week });
    setWeek({ squad: after.squad, rules: after.rules, confirms: [confirm, ...week.confirms] });
    return { saved: true };
  };
  const onUndo: TransfersPageProps["onUndo"] = async (id) => {
    const prior = before[id];
    if (prior) setWeek(prior);
    return { saved: true };
  };

  return (
    <TransfersPage
      {...TRANSFERS_NOW}
      {...week}
      {...opening(asked, squad)}
      view={rememberedView(VIEW_KEYS.transfers, TRANSFER_VIEWS)}
      onViewChange={keepView}
      now={previewNow}
      {...dev}
      onConfirm={onConfirm}
      onUndo={onUndo}
    />
  );
}
