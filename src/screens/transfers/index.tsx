import { MS_PER_MINUTE } from "../../../shared/time";
import { useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { ALREADY_UNLIMITED, buffOn, NeedsTeam, squadBack, timeIn, useDevState, useZone, type TransferBuff } from "../../parts";
import { BUY_SEARCH, SELL_SEARCH } from "../../paths";
import { BREAK } from "../../fixtures/break";
import { REMAKE } from "../../fixtures/week3";
import { previewNow } from "../../fixtures/weeks";
import { BreakPage } from "../../rift";
import { FIVE_PLAN, LIMITLESS, LIMITLESS_PLAN, PICTURE_PLAN, SOLD_PLAN, THREE_PLAN, TRANSFERS_NOW, TRANSFERS_PICTURE } from "./fixtures";
import { confirmTransfers, type Confirm } from "./confirm";
import { costWords } from "./Confirmed";
import { lineupIds } from "./lineup";
import { opening, type Asked } from "./opening";
import { moves, outOf, type SquadPlayer, type TransferRules } from "./plan";
import { ServerTransfers } from "./ServerTransfers";
import { TransfersPage, type Shut, type TransfersPageProps } from "./TransfersPage";
import { NOT_DONE, REFUSED_WHY, WORDS } from "./words";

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

/** That week with its one swap, Siwoo for Kingen, just confirmed. */
const KINGEN = PICTURE_PLAN.sold.flex!;
const DONE = confirmTransfers(
  PICTURE_WEEK.squad,
  TRANSFERS_PICTURE.players,
  PICTURE_WEEK.rules,
  [{ out: outOf(PICTURE_WEEK.squad, "flex").id, in: KINGEN.id }],
  lineupIds(PICTURE_WEEK.squad, PICTURE_PLAN),
);
const JUST_NOW = "just-now";
const DONE_WEEK: Week = {
  squad: DONE.squad,
  rules: DONE.rules,
  confirms: [{ id: JUST_NOW, at: "2027-01-19T21:20:00Z", local: "Tue 19 Jan 9:20pm", moves: DONE.moves, hit: DONE.hit }, ...PICTURE_WEEK.confirms],
};

type MadeUpBuff = Omit<TransferBuff, "state">;
/** Both buffs, as Limitless's pictures have them. */
const BOTH: readonly MadeUpBuff[] = [REMAKE, LIMITLESS];

/** A dev state: the week it starts from, and what the page opens with. */
interface DevOpening {
  week?: Week;
  page?: Partial<TransfersPageProps>;
  /** The buffs the page has: Remake alone, but in Limitless's pictures. */
  buffs?: readonly MadeUpBuff[];
  /** The buff already played, by name. */
  played?: string;
  /** The week before each confirm it opens with that can be undone, by the confirm's id. */
  before?: Record<string, Week>;
  /** Between the splits (approved/between-splits/). */
  between?: true;
}

/** The pictures' states (docs/design/approved/transfers/README.md), each opened by `?state=` in dev. */
const DEV: Record<string, DevOpening> = {
  ahead: { page: { aheadOpen: true } },
  "ahead-sold": { week: PICTURE_WEEK, page: { initialPlan: SOLD_PLAN, aheadOpen: true } },
  sold: { week: PICTURE_WEEK, page: { initialPlan: SOLD_PLAN } },
  bought: { week: PICTURE_WEEK, page: { initialPlan: PICTURE_PLAN } },
  confirm: { week: PICTURE_WEEK, page: { initialPlan: PICTURE_PLAN, reviewing: true } },
  "confirm-three": { week: { ...PICTURE_WEEK, rules: { ...PICTURE_WEEK.rules, freeTransfers: 2 } }, page: { initialPlan: THREE_PLAN, reviewing: true } },
  "confirm-five": { week: PICTURE_WEEK, page: { initialPlan: FIVE_PLAN, reviewing: true }, buffs: BOTH, played: REMAKE.name },
  "two-buffs": { buffs: BOTH },
  confirmed: { week: DONE_WEEK, before: { [JUST_NOW]: PICTURE_WEEK }, page: { justDone: { title: WORDS.confirmed, moves: moves(PICTURE_WEEK.squad, PICTURE_PLAN), cost: costWords(DONE.hit, PICTURE_WEEK.rules.hitPoints) } } },
  "ask-remake": { week: PICTURE_WEEK, page: { initialPlan: SOLD_PLAN, asking: REMAKE.name } },
  remake: { week: PICTURE_WEEK, page: { initialPlan: SOLD_PLAN }, played: REMAKE.name },
  "ask-limitless": { week: PICTURE_WEEK, page: { initialPlan: PICTURE_PLAN, asking: LIMITLESS.name }, buffs: BOTH },
  limitless: { week: PICTURE_WEEK, page: { initialPlan: LIMITLESS_PLAN }, buffs: BOTH, played: LIMITLESS.name },
  "limitless-confirm": { week: PICTURE_WEEK, page: { initialPlan: LIMITLESS_PLAN, reviewing: true }, buffs: BOTH, played: LIMITLESS.name },
  loading: { page: { shut: LOADING } },
  "break-transfers": { between: true },
};

/** A week once Remake is played (spec/06): every transfer free, those confirmed before it too, their hits dropped. */
const remade = (week: Week): Week => ({ ...week, rules: { ...week.rules, unlimited: true }, confirms: week.confirms.map((c) => ({ ...c, hit: 0 })) });

/** A week once Limitless is played (spec/06): no budget, team cap or limit on transfers, and the confirms before it stay as they were. */
const limitless = (week: Week): Week => ({ ...week, rules: { ...week.rules, unlimited: true, bank: null, teamCap: Infinity }, confirms: week.confirms.map((c) => ({ ...c, keeps: true })) });

const playedOn = (name: string, week: Week) => (name === LIMITLESS.name ? limitless(week) : remade(week));

/**
 * Without Convex: the made-up week. A confirm changes the squad and heads Confirmed · Week 4 until a reload; its
 * clock is the preview's, running on; Undo puts back the week before it. A buff's Play changes the
 * week's rules until a reload. `?state=` opens a picture's state in dev (`DEV`).
 */
function MadeUpTransfers({ asked }: { asked: Asked }) {
  const dev = useDevState(DEV);
  const zone = useZone();
  const [week, setWeek] = useState<Week>(() => {
    const start = dev?.week ?? { squad: TRANSFERS_NOW.squad, rules: TRANSFERS_NOW.rules, confirms: TRANSFERS_NOW.confirms };
    return dev?.played ? playedOn(dev.played, start) : start;
  });
  const [played, setPlayed] = useState(dev?.played);
  /** The week before each confirm made here, by its id. */
  const [before, setBefore] = useState(dev?.before ?? {});

  const onConfirm: TransfersPageProps["onConfirm"] = async (transfers, lineup) => {
    const after = confirmTransfers(week.squad, TRANSFERS_NOW.players, week.rules, transfers, lineup);
    // The preview's clock, or just past the picture's own confirms, which are dated after it: the newest is the one just made.
    const at = new Date(Math.max(previewNow(), ...week.confirms.map((c) => Date.parse(c.at) + MS_PER_MINUTE))).toISOString();
    const confirm: Confirm = { id: `c${week.confirms.length + 1}`, at, ...timeIn(at, zone), moves: after.moves, hit: after.hit };
    setBefore({ ...before, [confirm.id]: week });
    setWeek({ squad: after.squad, rules: after.rules, confirms: [confirm, ...week.confirms] });
    return { saved: true };
  };
  const onUndo: TransfersPageProps["onUndo"] = async (id) => {
    const prior = before[id];
    // The confirms the made-up week starts with have no week kept from before them.
    if (!prior) return { refused: `${NOT_DONE.undo} ${REFUSED_WHY.notLatestConfirm}` };
    // Remake frees the confirms before it too; one undone under Limitless goes back to a week it was already on in.
    setWeek(played === REMAKE.name ? remade(prior) : prior);
    return { saved: true };
  };
  const onPlayBuff: TransfersPageProps["onPlayBuff"] = async (name) => {
    setWeek(playedOn(name, week));
    setPlayed(name);
    return { saved: true };
  };
  /** A buff this week: on once played, greyed while the other is or in a week already unlimited (spec/06), else free to play. */
  const stateOf = ({ name, back }: MadeUpBuff): TransferBuff["state"] => {
    if (played === name) return { kind: "on", ...(back !== undefined && { then: squadBack(back) }) };
    if (played !== undefined) return { kind: "unavailable", why: buffOn(played) };
    return week.rules.unlimited ? { kind: "unavailable", why: ALREADY_UNLIMITED } : { kind: "available" };
  };

  if (dev?.between) return <BreakPage page="transfers" data={BREAK} />;
  return (
    <TransfersPage
      {...TRANSFERS_NOW}
      {...week}
      {...opening(asked, week.squad)}
      now={previewNow}
      {...dev?.page}
      buffs={(dev?.buffs ?? [REMAKE]).map((buff) => ({ ...buff, state: stateOf(buff) }))}
      onConfirm={onConfirm}
      onUndo={onUndo}
      onPlayBuff={onPlayBuff}
    />
  );
}
