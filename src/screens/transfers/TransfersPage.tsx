import { useState, type ReactNode } from "react";
import { cx, DeadlineHead, hitPts, LeaveGuard, LinkGo, MainAction, PageFrame, SaveBar, sum, useAnnounce, useDeadline, useToast, type DeadlineAt, type SaveOutcome } from "../../parts";
import { PATHS } from "../../paths";
import type { SquadSlot } from "../../rift";
import { Buffs, type TransferBuff } from "./Buffs";
import type { CardFacts, CardSeriesFacts } from "./card";
import { ConfirmSheet } from "./ConfirmSheet";
import { Confirmed } from "./Confirmed";
import { reviewBlock, type Confirm } from "./confirm";
import { bankNow, freeLeft, freeShown, freeUsed, hitOf, pendingHit } from "./costs";
import { holdersOf, lineupIds, type SlotHolder } from "./lineup";
import { firstFilters, roleFilterFor, type ListFilters } from "./list";
import { add, EMPTY_PLAN, inSlot, isMade, moves, outOf, remove, restore, slotHolding, type ListPlayer, type Note, type Plan, type SquadPlayer, type Step, type TransferRules } from "./plan";
import type { Fixture } from "./weekAgainst";
import { PlayerList } from "./PlayerList";
import { Bench, Starters } from "./Squad";
import { TransferCard, TransferFoot, type CardKey } from "./TransferCard";
import "./transfers.css";
import { transfersReady, WORDS } from "./words";
import { Money, Waiting, YourTransfers } from "./YourTransfers";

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
  /** `Week 4`. */
  week: string;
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
  /** Draws the tapped player's card with his series, where they are read as he is tapped. */
  withSeries?: (player: ListPlayer, draw: (series: CardSeriesFacts | undefined) => ReactNode) => ReactNode;
  initialPlan?: Plan;
  /** A player not in the nine, picked as a card's Buy opens Transfers: his card shows and the list is on his role. */
  picked?: string;
  /** Opens on the confirm sheet. */
  reviewing?: boolean;
  /** Confirm is off, and why: just after a deadline, while next week loads and prices move, or between the splits (spec/03). */
  shut?: Shut;
  /** Each transfer by id, and the nine after them, arranged by role: done, or why not. */
  onConfirm?: (transfers: { out: string; in: string }[], lineup: Record<SquadSlot, string>) => Promise<SaveOutcome>;
  onUndo?: (confirmId: string) => Promise<SaveOutcome>;
  /** The buffs played from this page (spec/06), where the page is given them; the section is not drawn without. */
  buffs?: readonly TransferBuff[];
  /** A buff's sheet open, by its name. */
  asking?: string;
  /** Plays a buff by name, from its sheet: done, or why not. */
  onPlayBuff?: (name: string) => Promise<SaveOutcome>;
  /** A save is kept for after Log in, so the browser leaves for the provider without asking. */
  keptForLogIn?: boolean;
}

/** Whose card shows before any tap: the latest bought, else the player just sold, else no one. */
function firstShown(squad: SquadPlayer[], plan: Plan): string | null {
  const bought = moves(squad, plan).filter(isMade);
  return bought.at(-1)?.in.id ?? (plan.replacing ? outOf(squad, plan.replacing).id : null);
}

/**
 * Transfers (docs/design/approved/transfers/): the head with the week, the deadline and its countdown; under a heavy
 * rule the money and the buffs over the seven starters, the bench and the player's card as one strip, and at the right
 * the player list; under both the week's confirms, shut; and the save bar pinned to the window's foot, with the change
 * waiting in it. On a phone the squad is short rows, then the list, Your transfers and Confirmed, and a tapped player
 * has the foot's one row in his card's place; a second tap on him, or his key, gives the save bar back.
 * A confirm refused says why and keeps the plan.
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
  /** The confirm sheet, open for the plan it was opened on: a deadline passing closes it with the plan. */
  const [reviewingFor, setReviewingFor] = useState(props.reviewing ? openFor : null);
  const reviewing = reviewingFor === madeFor;
  const setReviewing = (open: boolean) => setReviewingFor(open ? madeFor : null);
  /** What the last step did, kept as the plan is: a deadline passing clears it. */
  const [noted, setNoted] = useState<{ for: string; note: Note | null }>({ for: madeFor, note: null });
  const note = noted.for === madeFor ? noted.note : null;
  const setNote = (next: Note | null) => setNoted({ for: madeFor, note: next });
  const picked = props.players.find((p) => p.id === props.picked);
  /** Whose card shows, and whether a tap chose him: a tapped player's slot is framed or his row marked. Before any tap the card is the latest step's. */
  const [shown, setShown] = useState<string | null>(() => picked?.id ?? firstShown(squad, plan));
  const [byTap, setByTap] = useState(picked !== undefined);
  const tapped = byTap ? shown : null;
  const [filters, setFilters] = useState<ListFilters>(() => firstFilters(props.players, picked?.role ?? roleFilterFor(squad, plan)));
  const [sending, setSending] = useState(false);
  const [asking, setAsking] = useState<string | null>(props.asking ?? null);
  const { toast, say } = useToast();

  const all = moves(squad, plan);
  const done = all.filter(isMade);
  const made = done.length;
  const hit = pendingHit(rules, made);
  const bank = bankNow(squad, plan, rules.bank);
  const holders = holdersOf(squad, plan);
  const card = shown ? [...squad, ...props.players].find((p) => p.id === shown) : undefined;
  const bought = new Set(done.map((m) => m.in.id));
  const isNew = (holder: SlotHolder) => !holder.empty && bought.has(holder.player.id);
  /** A tap shows a player's card; a second tap on him lets him go, his card staying. */
  const tap = (id: string) => {
    setByTap(tapped !== id);
    setShown(id);
  };

  /**
   * A step taken: the plan after it; the list moves to a newly sold player's role; his card shows, with no tap
   * on it. What it did, or why not, is said at the list's top (Craig, 26 Nov 2026), a sale's and a
   * restore's too, so it never still names a buy a later step undid. The line is a live region, so it is read out.
   */
  const take = (step: Step, who: string) => {
    setNote(step);
    if (step.plan === plan) return;
    if (step.plan.replacing && step.plan.replacing !== plan.replacing) setFilters({ ...filters, role: roleFilterFor(squad, step.plan) });
    setPlan(step.plan);
    setShown(who);
    setByTap(false);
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
  /** The card's one key: `× Sell` for one of the nine, `Put back` for one whose slot stands empty, `+ Buy` for anyone else. */
  const cardKey = (p: ListPlayer): { does: CardKey; onKey: () => void } => {
    const slot = slotHolding(squad, plan, p.id);
    if (slot) return { does: "sell", onKey: () => sell(slot) };
    const own = squad.find((one) => one.id === p.id)?.slot;
    if (own && inSlot(squad, plan, own) === null) return { does: "putBack", onKey: () => putBack(own) };
    return { does: "buy", onKey: () => buy(p) };
  };
  const reset = () => {
    setPlan(EMPTY_PLAN);
    setNote(null);
    setByTap(false);
  };
  /** A confirm, an Undo or a buff on its way, one at a time: whether it was done, and if not why, said. */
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
  const playBuff = async (name: string) => {
    await send(props.onPlayBuff?.(name) ?? DONE);
    setAsking(null);
  };
  const now = props.now?.();
  const shut = props.shut && (props.shut.until === null || now === undefined || now < props.shut.until) ? props.shut.why : undefined;
  const block = deadline.passed ? WORDS.loading : (shut ?? reviewBlock(squad, plan, rules));
  const withSeries = props.withSeries ?? ((_, draw) => draw(undefined));
  const squadProps = { holders, fixtures, tapped, isNew, onShow: (holder: SlotHolder) => tap(holder.player.id), onSell: sell, onFill: fill, onBack: putBack };
  const weekHit = sum(props.confirms.map((c) => c.hit));
  /** The tapped player's row in a phone's foot, in his card's place. */
  const tappedCard = tapped && card ? { player: card, ...cardKey(card) } : undefined;
  const draft = all.map((m, i) => ({ ...m, hit: hitOf(rules, all.slice(0, i).filter(isMade).length) }));

  return (
    <PageFrame wide screen="transfers" active="transfers" account={props.account}>
      <DeadlineHead title={WORDS.title} week={props.week} local={deadline.local} countdown={deadline.countdown} wide>
        <LinkGo go={{ to: PATHS.priceChanges }}>{WORDS.priceChanges}</LinkGo>
      </DeadlineHead>
      <div className="transfers__work">
        <div className="transfers__stage">
          <div className="transfers__top">
            <Money bank={bank} free={freeShown(rules, freeLeft(rules, made))} hit={hit} />
            {props.buffs && (
              <Buffs
                buffs={props.buffs}
                week={props.week}
                weekHit={weekHit > 0 ? hitPts(weekHit) : undefined}
                asking={asking}
                sending={sending}
                onAsk={setAsking}
                onBack={() => setAsking(null)}
                onPlay={(name) => void playBuff(name)}
              />
            )}
          </div>
          <Starters {...squadProps} title={`${props.week} lineup`} />
          <Bench {...squadProps} />
          {card && withSeries(card, (series) => <TransferCard player={card} facts={props.cards[card.id]} series={series} thisWeek={fixtures[card.team]?.length ?? 0} {...cardKey(card)} />)}
        </div>
        <div className="transfers__side">
          <PlayerList {...props} plan={plan} filters={filters} note={note} tapped={tapped} onFilters={setFilters} onShow={(p) => tap(p.id)} onBuy={buy} />
        </div>
        {(draft.length > 0 || props.confirms.length > 0) && (
          <div className="transfers__under">
            <YourTransfers draft={draft} />
            <Confirmed confirms={props.confirms} hitPoints={rules.hitPoints} sending={sending} onUndo={undo} />
          </div>
        )}
      </div>
      <SaveBar
        aside="pickCard"
        waiting={draft.length > 0 && <Waiting draft={draft} replacing={plan.replacing} />}
        label={WORDS.saveLabel}
        count={block ?? transfersReady(made)}
        over={tappedCard && <TransferFoot {...tappedCard} />}
        apart={
          // With nothing to clear Reset stands grey, as Pick Team's, and does nothing.
          <button type="button" className={cx("transfers__reset key-bare hover-line", all.length === 0 && "transfers__reset--idle")} onClick={reset}>
            {WORDS.reset}
          </button>
        }
      >
        {/* Why it is off leads the bar, so the key's own reason stays empty. */}
        <MainAction wide tall disabledReason={block === undefined ? undefined : ""} onClick={() => setReviewing(true)}>
          {WORDS.review}
        </MainAction>
      </SaveBar>
      {/* A sale or a buy not yet confirmed asks before the page is left (spec/12). */}
      <LeaveGuard unsaved={all.length > 0 && !props.keptForLogIn} />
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
