import { useState } from "react";
import { Deadline, LeaveGuard, PageFrame, PageHead, SideSponsor, useAnnounce, useDeadline, ViewToggle, type DeadlineAt } from "../../parts";
import { PATHS } from "../../paths";
import { RIFT_VIEW, type SquadSlot } from "../../rift";
import type { CardFacts } from "./card";
import { ConfirmSheet } from "./ConfirmSheet";
import { Confirmed } from "./Confirmed";
import { byRole, lineupIds, type SlotHolder } from "./lineup";
import {
  add,
  bankNow,
  EMPTY_PLAN,
  freeLeft,
  freeShown,
  freeUsed,
  hitOf,
  inSlot,
  moves,
  NO_FILTERS,
  outOf,
  pendingHit,
  remove,
  restore,
  reviewBlock,
  roleFilterFor,
  slotHolding,
  transfersMade,
  type Confirm,
  type Fixture,
  type ListFilters,
  type ListPlayer,
  type Note,
  type Plan,
  type SquadPlayer,
  type Step,
  type TransferRules,
} from "./plan";
import { PlayerList } from "./PlayerList";
import { RiftSquad } from "./RiftSquad";
import { SquadList } from "./SquadList";
import { TransferCard } from "./TransferCard";
import "./transfers.css";
import { WORDS } from "./words";
import { YourTransfers } from "./YourTransfers";

/** Transfers' two views: the nine on the Rift, or listed by role (Craig, 16 Nov 2026). */
export const TRANSFER_VIEWS = [RIFT_VIEW, WORDS.listView] as const;
export type View = (typeof TRANSFER_VIEWS)[number];

export interface TransfersPageProps {
  /** The account menu's team name. */
  account: string;
  competition: string;
  /** `Week 4`. */
  week: string;
  /** The last week whose points the List view shows. */
  lastWeek: number;
  /** This week's deadline, the one Confirm is for. */
  deadline: DeadlineAt & { countdown: string };
  /** The next gameweek's: the countdown turns to it once this week's passes (spec/12). */
  nextDeadline: DeadlineAt;
  /** The clock, in ms: with it the deadline counts down, and passing it on the open page clears the plan and locks Confirm (spec/12, Craig, 8 Dec 2026). */
  now?: () => number;
  squad: SquadPlayer[];
  players: ListPlayer[];
  rules: TransferRules;
  /** This week's confirms, in any order: Confirmed lists them newest first. */
  confirms: Confirm[];
  /** Each team's opponents this week. */
  fixtures: Record<string, Fixture[]>;
  /** The teams the Team filter offers. */
  teams: string[];
  /** Each person's card figures, by id. */
  cards: Record<string, CardFacts>;
  initialPlan?: Plan;
  /** A player not in the nine, picked as a card's Buy opens Transfers: his card shows and the list is on his role. */
  picked?: string;
  /** The manager's last choice; Rift view on his first visit (spec/12). */
  view?: View;
  onViewChange?: (view: View) => void;
  /** Opens on the confirm sheet. */
  reviewing?: boolean;
  /** Just after a deadline, while next week loads and prices move: no confirm (spec/03, After a deadline). */
  loading?: boolean;
  /** Each transfer by id, and the nine after them, arranged by role. */
  onConfirm?: (transfers: { out: string; in: string }[], lineup: Record<SquadSlot, string>) => void;
  onUndo?: (confirmId: string) => void;
}

/** Whose card shows before any tap: the latest bought, else the player just sold, else no one. */
function firstShown(squad: SquadPlayer[], plan: Plan): string | null {
  const bought = moves(squad, plan).filter((m) => m.in !== null);
  return bought.at(-1)?.in?.id ?? (plan.replacing ? outOf(squad, plan.replacing).id : null);
}

/**
 * Transfers (docs/design/approved/transfers/): the title line with the week, the deadline and the views;
 * the Rift with all nine by role (or List view's table) and beside it Your transfers and Confirmed; the
 * tapped player's card under both; the player list in the side column. The main column stays on screen
 * while the list scrolls.
 */
export function TransfersPage(props: TransfersPageProps) {
  const { squad, rules, fixtures } = props;
  const announce = useAnnounce();
  const deadline = useDeadline(props.deadline, props.nextDeadline, props.now);
  /**
   * Each plan is kept for the deadline it was made before: one made before a deadline that has since
   * passed clears (spec/12, Craig, 8 Dec 2026). The page opens with its plan made before this week's.
   */
  const madeFor = `${props.deadline.at}${deadline.passed ? " passed" : ""}`;
  const [planned, setPlanned] = useState({ for: props.deadline.at, plan: props.initialPlan ?? EMPTY_PLAN });
  const plan = planned.for === madeFor ? planned.plan : EMPTY_PLAN;
  const setPlan = (next: Plan) => setPlanned({ for: madeFor, plan: next });
  const [view, setView] = useState<View>(props.view ?? RIFT_VIEW);
  /** The confirm sheet, open for the plan it was opened on: a deadline passing closes it with the plan. */
  const [reviewingFor, setReviewingFor] = useState(props.reviewing ? props.deadline.at : null);
  const reviewing = reviewingFor === madeFor;
  const setReviewing = (open: boolean) => setReviewingFor(open ? madeFor : null);
  /** What the last step did, kept as the plan is: a deadline passing clears it. */
  const [noted, setNoted] = useState<{ for: string; note: Note | null }>({ for: madeFor, note: null });
  const note = noted.for === madeFor ? noted.note : null;
  const setNote = (next: Note | null) => setNoted({ for: madeFor, note: next });
  const picked = props.players.find((p) => p.id === props.picked);
  const [shown, setShown] = useState<string | null>(() => picked?.id ?? firstShown(squad, plan));
  const [filters, setFilters] = useState<ListFilters>({ ...NO_FILTERS, role: picked?.role ?? roleFilterFor(squad, plan) });

  const made = transfersMade(squad, plan);
  const hit = pendingHit(rules, made);
  const bank = bankNow(squad, plan, rules.bank);
  const all = moves(squad, plan);
  const done = all.filter((m): m is { out: SquadPlayer; in: ListPlayer } => m.in !== null);
  const groups = byRole(squad, plan);
  const card = shown ? [...squad, ...props.players].find((p) => p.id === shown) : undefined;
  const bought = new Set(done.map((m) => m.in.id));
  const isNew = (holder: SlotHolder) => !holder.empty && bought.has(holder.player.id);
  const show = (holder: SlotHolder) => setShown(holder.player.id);

  /** A step taken: the plan after it; the list moves to a newly sold player's role; his card shows. */
  const take = (step: Step, who: string) => {
    if (step.plan === plan) return;
    if (step.plan.replacing && step.plan.replacing !== plan.replacing) setFilters({ ...filters, role: roleFilterFor(squad, step.plan) });
    setPlan(step.plan);
    setShown(who);
  };
  /**
   * What the last step did is said at the list's top (Craig, 26 Nov 2026), a sale's and a restore's
   * too, so it never still names a buy a later step undid. The line is a live region, so it is read out.
   */
  const sell = (slot: SquadSlot) => {
    const step = remove(squad, plan, slot);
    take(step, (inSlot(squad, plan, slot) ?? outOf(squad, slot)).id);
    setNote(step);
  };
  const putBack = (slot: SquadSlot) => {
    const step = restore(squad, plan, slot);
    take(step, outOf(squad, slot).id);
    setNote(step);
  };
  const buy = (p: ListPlayer) => {
    const step = add(squad, plan, p, rules);
    take(step, p.id);
    setNote(step);
  };
  /** An empty slot's `+`: the list fills it, on its sold player's role. */
  const fill = (slot: SquadSlot) => {
    const next = { ...plan, replacing: slot };
    setPlan(next);
    setFilters({ ...filters, role: roleFilterFor(squad, next) });
  };
  /** The card's one key: `× Sell` for one of the nine, `+ Buy` for anyone else. */
  const cardKey = (p: ListPlayer) => {
    const slot = slotHolding(squad, plan, p.id);
    if (slot) sell(slot);
    else buy(p);
  };
  const reset = () => {
    setPlan(EMPTY_PLAN);
    setNote(null);
  };
  const chooseView = (next: View) => {
    setView(next);
    props.onViewChange?.(next);
  };

  const side = (
    <>
      <PlayerList {...props} plan={plan} filters={filters} note={note} shown={shown} onFilters={setFilters} onShow={(p) => setShown(p.id)} onBuy={buy} />
      <SideSponsor />
    </>
  );

  return (
    <PageFrame screen="transfers" active="transfers" account={props.account} side={side} wideSide sponsorNoted>
      <PageHead
        title={WORDS.title}
        hangul={WORDS.hangul}
        link={{ label: WORDS.priceChanges, go: { to: PATHS.priceChanges } }}
        line={
          <>
            <span className="transfers__week quiet">
              {props.competition} {props.week}
            </span>
            <span className="transfers__deadline">
              <Deadline local={deadline.local} countdown={deadline.countdown} />
            </span>
            <span className="transfers__views">
              <ViewToggle options={TRANSFER_VIEWS} chosen={view} onChoose={chooseView} label={WORDS.view} />
            </span>
          </>
        }
      />
      <div className="transfers__object">
        {view === RIFT_VIEW ? (
          <RiftSquad groups={groups} fixtures={fixtures} shown={shown} isNew={isNew} onShow={show} onSell={sell} onFill={fill} onBack={putBack} />
        ) : (
          <SquadList
            groups={groups}
            fixtures={fixtures}
            lastWeek={props.lastWeek}
            shown={shown}
            isNew={isNew}
            onShow={show}
            onTap={(holder) => (holder.empty ? putBack(holder.slot) : sell(holder.slot))}
          />
        )}
        <div className="transfers__column">
          <YourTransfers
            free={freeShown(rules, freeLeft(rules, made))}
            hit={hit}
            bank={bank}
            draft={all.map((m, i) => ({ ...m, hit: hitOf(rules, all.slice(0, i).filter((before) => before.in !== null).length) }))}
            block={props.loading || deadline.passed ? WORDS.loading : reviewBlock(squad, plan, rules)}
            onReset={reset}
            onReview={() => setReviewing(true)}
          />
          <Confirmed
            week={props.week}
            confirms={props.confirms}
            onUndo={(id) => {
              reset();
              props.onUndo?.(id);
            }}
          />
        </div>
      </div>
      {/* A sale or a buy not yet confirmed asks before the page is left (spec/12). */}
      <LeaveGuard unsaved={all.length > 0} />
      {card && <TransferCard player={card} facts={props.cards[card.id]} mine={slotHolding(squad, plan, card.id) !== undefined} onKey={() => cardKey(card)} />}
      {reviewing && (
        <ConfirmSheet
          transfers={done}
          hit={hit}
          freeUsed={freeShown(rules, freeUsed(rules, made))}
          bankFrom={rules.bank}
          bankTo={bank}
          deadline={props.deadline}
          onBack={() => setReviewing(false)}
          onConfirm={() => {
            props.onConfirm?.(
              done.map((m) => ({ out: m.out.id, in: m.in.id })),
              lineupIds(squad, plan),
            );
            setReviewing(false);
            reset();
            announce(WORDS.confirmed);
          }}
        />
      )}
    </PageFrame>
  );
}
