import { useState } from "react";
import { Deadline, LeaveGuard, PageFrame, PageHead, SideSponsor, useAnnounce, useDeadline, useToast, ViewToggle, type DeadlineAt, type SaveOutcome } from "../../parts";
import { PATHS } from "../../paths";
import { RIFT_VIEW, type SquadSlot } from "../../rift";
import type { CardFacts } from "./types";
import { ConfirmSheet } from "./ConfirmSheet";
import { Confirmed } from "./Confirmed";
import { reviewBlock, type Confirm } from "./confirm";
import { bankNow, freeLeft, freeShown, freeUsed, hitOf, pendingHit } from "./costs";
import { byRole, lineupIds, type SlotHolder } from "./lineup";
import { firstFilters, roleFilterFor, type ListFilters } from "./list";
import { add, EMPTY_PLAN, inSlot, isMade, moves, outOf, remove, restore, slotHolding, type ListPlayer, type Note, type Plan, type SquadPlayer, type Step, type TransferRules } from "./rules";
import type { Fixture } from "./weekAgainst";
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

/** Why Confirm is off, and until when, in ms: null until the page's data says otherwise. */
export interface Shut {
  why: string;
  until: number | null;
}

/** What a confirm or an Undo does where nothing answers it, as in a picture. */
const DONE = Promise.resolve<SaveOutcome>({ saved: true });

export interface TransfersPageProps {
  /** The account menu's team name. */
  account: string;
  competition: string;
  /** `Week 4`. */
  week: string;
  /** The last week whose points the List view shows; null in the first. */
  lastWeek: number | null;
  /** This week's deadline, the one Confirm is for. */
  deadline: DeadlineAt & { countdown: string };
  /** The next gameweek's: the countdown turns to it once this week's passes (spec/12); null in the last. */
  nextDeadline: DeadlineAt | null;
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
  /** Confirm is off, and why: just after a deadline, while next week loads and prices move, or between the splits (spec/03). */
  shut?: Shut;
  /** Each transfer by id, and the nine after them, arranged by role: done, or why not. */
  onConfirm?: (transfers: { out: string; in: string }[], lineup: Record<SquadSlot, string>) => Promise<SaveOutcome>;
  onUndo?: (confirmId: string) => Promise<SaveOutcome>;
}

/** Whose card shows before any tap: the latest bought, else the player just sold, else no one. */
function firstShown(squad: SquadPlayer[], plan: Plan): string | null {
  const bought = moves(squad, plan).filter(isMade);
  return bought.at(-1)?.in.id ?? (plan.replacing ? outOf(squad, plan.replacing).id : null);
}

/**
 * Transfers (docs/design/approved/transfers/): the title line with the week, the deadline and the views;
 * the Rift with all nine by role (or List view's table) and beside it Your transfers and Confirmed; the
 * tapped player's card under both; the player list in the side column. The main column stays on screen
 * while the list scrolls. A confirm refused says why and keeps the plan.
 */
export function TransfersPage(props: TransfersPageProps) {
  const { squad, rules, fixtures } = props;
  const announce = useAnnounce();
  const deadline = useDeadline(props.deadline, props.nextDeadline, props.now);
  /**
   * Each plan is kept for the deadline it was made before: one made before a deadline that has since
   * passed clears (spec/12, Craig, 8 Dec 2026). The page opens with its plan made before this week's.
   * It is kept for its squad too: a confirm or an Undo landing, from here or another page, clears it.
   */
  const openFor = [props.deadline.at, ...squad.map((p) => `${p.slot}:${p.id}`)].join(" ");
  const madeFor = `${openFor}${deadline.passed ? " passed" : ""}`;
  const [planned, setPlanned] = useState({ for: openFor, plan: props.initialPlan ?? EMPTY_PLAN });
  const plan = planned.for === madeFor ? planned.plan : EMPTY_PLAN;
  const setPlan = (next: Plan) => setPlanned({ for: madeFor, plan: next });
  const [view, setView] = useState<View>(props.view ?? RIFT_VIEW);
  /** The confirm sheet, open for the plan it was opened on: a deadline passing closes it with the plan. */
  const [reviewingFor, setReviewingFor] = useState(props.reviewing ? openFor : null);
  const reviewing = reviewingFor === madeFor;
  const setReviewing = (open: boolean) => setReviewingFor(open ? madeFor : null);
  /** What the last step did, kept as the plan is: a deadline passing clears it. */
  const [noted, setNoted] = useState<{ for: string; note: Note | null }>({ for: madeFor, note: null });
  const note = noted.for === madeFor ? noted.note : null;
  const setNote = (next: Note | null) => setNoted({ for: madeFor, note: next });
  const picked = props.players.find((p) => p.id === props.picked);
  const [shown, setShown] = useState<string | null>(() => picked?.id ?? firstShown(squad, plan));
  const [filters, setFilters] = useState<ListFilters>(() => firstFilters(props.players, picked?.role ?? roleFilterFor(squad, plan)));
  const [sending, setSending] = useState(false);
  const { toast, say } = useToast();

  const all = moves(squad, plan);
  const done = all.filter(isMade);
  const made = done.length;
  const hit = pendingHit(rules, made);
  const bank = bankNow(squad, plan, rules.bank);
  const groups = byRole(squad, plan);
  const card = shown ? [...squad, ...props.players].find((p) => p.id === shown) : undefined;
  const bought = new Set(done.map((m) => m.in.id));
  const isNew = (holder: SlotHolder) => !holder.empty && bought.has(holder.player.id);
  const show = (holder: SlotHolder) => setShown(holder.player.id);

  /**
   * A step taken: the plan after it; the list moves to a newly sold player's role; his card shows.
   * What it did, or why not, is said at the list's top (Craig, 26 Nov 2026), a sale's and a restore's
   * too, so it never still names a buy a later step undid. The line is a live region, so it is read out.
   */
  const take = (step: Step, who: string) => {
    setNote(step);
    if (step.plan === plan) return;
    if (step.plan.replacing && step.plan.replacing !== plan.replacing) setFilters({ ...filters, role: roleFilterFor(squad, step.plan) });
    setPlan(step.plan);
    setShown(who);
  };
  const sell = (slot: SquadSlot) => take(remove(squad, plan, slot), (inSlot(squad, plan, slot) ?? outOf(squad, slot)).id);
  const putBack = (slot: SquadSlot) => take(restore(squad, plan, slot, rules), outOf(squad, slot).id);
  const buy = (p: ListPlayer) => take(add(squad, plan, p, rules), p.id);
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
  /** A confirm or an Undo on its way, one at a time: whether it was done, and if not why, said. */
  const send = async (answer: Promise<SaveOutcome>) => {
    setSending(true);
    const outcome = await answer;
    setSending(false);
    if ("refused" in outcome) say(outcome.refused);
    return "saved" in outcome;
  };
  const confirm = async () => {
    setNote(null);
    const sent = done.map((m) => ({ out: m.out.id, in: m.in.id }));
    const confirmed = await send(props.onConfirm?.(sent, lineupIds(squad, plan)) ?? DONE);
    setReviewing(false);
    if (!confirmed) return;
    reset();
    announce(WORDS.confirmed);
  };
  /** Undo clears the changes not confirmed yet too (spec/03). */
  const undo = (id: string) => {
    reset();
    void send(props.onUndo?.(id) ?? DONE);
  };
  const now = props.now?.();
  const shut = props.shut && (props.shut.until === null || now === undefined || now < props.shut.until) ? props.shut.why : undefined;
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
    <PageFrame screen="transfers" active="transfers" account={props.account} side={side} wideSide stackNarrow sponsorNoted>
      <PageHead
        title={WORDS.title}
        hangul={WORDS.hangul}
        link={{ label: WORDS.priceChanges, go: { to: PATHS.priceChanges } }}
        line={
          <>
            <span className="page-head__line-week quiet">
              {props.competition} {props.week}
            </span>
            <span className="page-head__deadline">
              <Deadline local={deadline.local} countdown={deadline.countdown} />
            </span>
            <span className="page-head__views">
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
            draft={all.map((m, i) => ({ ...m, hit: hitOf(rules, all.slice(0, i).filter(isMade).length) }))}
            block={deadline.passed ? WORDS.loading : (shut ?? reviewBlock(squad, plan, rules))}
            onReset={reset}
            onReview={() => setReviewing(true)}
          />
          <Confirmed
            week={props.week}
            confirms={props.confirms}
            sending={sending}
            onUndo={undo}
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
          sending={sending}
          onConfirm={() => void confirm()}
        />
      )}
      {toast}
    </PageFrame>
  );
}
