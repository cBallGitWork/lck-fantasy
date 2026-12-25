import { useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { browserZone, NeedsTeam, timeIn, useDevState, type BuffState } from "../../parts";
import { BUY_SEARCH, SELL_SEARCH } from "../../paths";
import { BREAK } from "../../fixtures/break";
import { previewNow } from "../../fixtures/weeks";
import { BreakPage } from "../../rift";
import { PICTURE_PLAN, REMAKE, SOLD_PLAN, TRANSFERS_NOW, TRANSFERS_PICTURE } from "./fixtures";
import { confirmTransfers, type Confirm } from "./confirm";
import { opening, type Asked } from "./opening";
import type { SquadPlayer, TransferRules } from "./plan";
import { ServerTransfers } from "./ServerTransfers";
import { TransfersPage, type Shut, type TransfersPageProps } from "./TransfersPage";
import { WORDS } from "./words";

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
      <ServerTransfers asked={asked} />
    </NeedsTeam>
  );
}

/** What a confirm changes: the nine, the bank and free transfers, and the week's confirms. */
type Week = { squad: SquadPlayer[]; rules: TransferRules; confirms: Confirm[] };

/** The locked hour after a deadline, for the dev state. */
const LOADING: Shut = { why: WORDS.loading, until: null };

/** The picture's week (approved/transfers/1440.png): two confirms made and no free transfer left. */
const PICTURE_WEEK: Week = { squad: TRANSFERS_PICTURE.squad, rules: TRANSFERS_PICTURE.rules, confirms: TRANSFERS_PICTURE.confirms };

/** A dev state: the week it starts from, and what the page opens with. */
interface DevOpening {
  week?: Week;
  page?: Partial<TransfersPageProps>;
  /** Remake already played. */
  remade?: true;
  /** Between the splits (approved/between-splits/). */
  between?: true;
}

/** The pictures' states (docs/design/approved/transfers/README.md), each opened by `?state=` in dev. */
const DEV: Record<string, DevOpening> = {
  sold: { week: PICTURE_WEEK, page: { initialPlan: SOLD_PLAN } },
  bought: { week: PICTURE_WEEK, page: { initialPlan: PICTURE_PLAN } },
  confirm: { week: PICTURE_WEEK, page: { initialPlan: PICTURE_PLAN, reviewing: true } },
  "ask-remake": { week: PICTURE_WEEK, page: { initialPlan: SOLD_PLAN, asking: REMAKE.name } },
  remake: { week: PICTURE_WEEK, page: { initialPlan: SOLD_PLAN }, remade: true },
  loading: { page: { shut: LOADING } },
  "break-transfers": { between: true },
};

/** A week once Remake is played (spec/06): every transfer free, those confirmed before it too, their hits dropped. */
const remade = (week: Week): Week => ({ ...week, rules: { ...week.rules, unlimited: true }, confirms: week.confirms.map((c) => ({ ...c, hit: 0 })) });

/**
 * Without Convex: the made-up week. A confirm changes the squad and heads Confirmed · Week 4 until a reload; its
 * clock is the preview's, running on; Undo puts back the week before it. Remake's Play makes the week's transfers
 * free until a reload. `?state=` opens a picture's state in dev (`DEV`).
 */
function MadeUpTransfers({ asked }: { asked: Asked }) {
  const dev = useDevState(DEV);
  const [week, setWeek] = useState<Week>(() => {
    const start = dev?.week ?? { squad: TRANSFERS_NOW.squad, rules: TRANSFERS_NOW.rules, confirms: TRANSFERS_NOW.confirms };
    return dev?.remade ? remade(start) : start;
  });
  const [remakeOn, setRemakeOn] = useState(dev?.remade === true);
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
    if (prior) setWeek(remakeOn ? remade(prior) : prior);
    return { saved: true };
  };
  const onPlayBuff: TransfersPageProps["onPlayBuff"] = async () => {
    setWeek(remade(week));
    setRemakeOn(true);
    return { saved: true };
  };
  /** Remake this week: on once played, greyed in a week already unlimited (spec/06), else free to play. */
  const remake: BuffState = remakeOn ? { kind: "on" } : week.rules.unlimited ? { kind: "unavailable", why: WORDS.alreadyUnlimited } : { kind: "available" };

  if (dev?.between) return <BreakPage page="transfers" data={BREAK} />;
  return (
    <TransfersPage
      {...TRANSFERS_NOW}
      {...week}
      {...opening(asked, week.squad)}
      now={previewNow}
      {...dev?.page}
      buffs={[{ ...REMAKE, state: remake }]}
      onConfirm={onConfirm}
      onUndo={onUndo}
      onPlayBuff={onPlayBuff}
    />
  );
}
