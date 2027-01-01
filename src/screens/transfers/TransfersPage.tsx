import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { cx, DeadlineHead, hitPts, formatWon, LeaveGuard, ArrowLink, MainAction, PageFrame, SideOver, sum, useAnnounce, useDeadline, useToast, usePhone, useWrapped, type DeadlineAt, type SaveOutcome, type TransferBuff } from "../../parts";
import { PATHS } from "../../paths";
import { FixturesKey, type SquadSlot, type WeeksAhead } from "../../rift";
import { Buffs } from "./Buffs";
import type { CardFacts, CardSeriesFacts } from "./card";
import { ConfirmSheet } from "./ConfirmSheet";
import { Confirmed, costLabel, costWords } from "./Confirmed";
import { newestFirst, ownConfirms, reviewBlock, type Confirm } from "./confirm";
import { bankNow, freeLeft, freeShown, pendingHit } from "./costs";
import { captainMoves, holdersOf, lineupIds, type SlotHolder } from "./lineup";
import { firstFilters, roleFilterFor } from "./list";
import { add, EMPTY_PLAN, inSlot, isMade, moves, outOf, remove, restore, roleNeeded, slotHolding, undoSwap, type ListPlayer, type Plan, type SquadPlayer, type Step, type TransferRules } from "./plan";
import type { Fixture } from "./plan";
import { Foot } from "./Foot";
import { JustDone, type JustDoneFacts } from "./JustDone";
import { Money } from "./Money";
import { LEAVING_ID, PlayerList, SEARCH_ID } from "./PlayerList";
import { Squad } from "./Squad";
import { slotId } from "./squadSlot";
import { TransferCard, TransferFoot, type CardKey } from "./TransferCard";
import "./transfers.css";
import { useFilters } from "./useFilters";
import { chooseA, chooseSome, needed, nextCosts, overBy, reviewThese, toConfirmed, WORDS } from "./words";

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
  /** The next weeks past this one, and how hard each opponent is, 1 to 5: the list shows them beside this week's. */
  ahead?: WeeksAhead;
  /** Opens on the next weeks. */
  aheadOpen?: boolean;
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
  /** Opens just after a confirm, with what went through. */
  justDone?: JustDoneFacts;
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

/** The confirms' id, so the foot can lead to them. */
const CONFIRMED_ID = "transfers-confirmed";

/** What a press leads to: brought into the window, clear of the foot as tall as it stands now, and given focus where the key pressed has gone. */
function bringIn(id: string) {
  const at = document.getElementById(id);
  const key = at?.matches("input") ? at : at?.querySelector<HTMLElement>("button, [tabindex]");
  key?.focus({ preventScroll: true });
  const foot = document.querySelector<HTMLElement>(".save-bar");
  if (at && foot) at.style.scrollMarginBottom = `calc(${foot.offsetHeight}px + var(--s-3))`;
  at?.scrollIntoView({ block: "nearest" });
}

/**
 * Transfers (docs/design/approved/transfers/): the head with the week, the deadline and its countdown; under a heavy
 * rule the money and the buffs over the squad, a row a player, and at the right the player list, a tapped player's card
 * open under his row in either; under both the week's confirms, shut; and the foot of the window, which says the next thing to do
 * and lists every swap not confirmed. In a narrower window the list stands over the page as a sale opens it. On a phone
 * a tapped player has the foot's one row in his card's place; a second tap on him, or his key, gives the foot back.
 * A step refused says why where it was pressed; a confirm refused says why and keeps the plan.
 */
export function TransfersPage(props: TransfersPageProps) {
  const { squad, rules, fixtures } = props;
  const announce = useAnnounce();
  const [looksAhead, setLooksAhead] = useState(props.aheadOpen ?? false);
  const ahead = looksAhead ? props.ahead : undefined;
  const fixturesKey = props.ahead && <FixturesKey week={props.week} ahead={props.ahead} open={looksAhead} onOpen={setLooksAhead} />;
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
  /** A step refused, said where it was pressed: on the player's row, or on the slot. */
  const [warned, setWarned] = useState<{ for: string; id: string; slot?: SquadSlot; text: string } | null>(null);
  const warning = warned?.for === madeFor ? warned : null;
  const picked = props.players.find((p) => p.id === props.picked);
  /** The list over the page, in a window with no room for it beside the squad: open for the plan it was opened on. Until it
   *  is opened or shut, a player picked to buy opens it on his card, but on a phone, where the foot has him. */
  const [choosingFor, setChoosingFor] = useState<string | null>();
  const phone = usePhone();
  const choosing = (choosingFor === undefined && picked && !phone ? openFor : choosingFor) === madeFor;
  const setChoosing = (open: boolean) => setChoosingFor(open ? madeFor : null);
  const wrapped = useWrapped();
  /** What has just gone through, until the next step or the deadline. */
  const [just, setJust] = useState<JustDoneFacts | null>(props.justDone ?? null);
  const [confirmsOpen, setConfirmsOpen] = useState(false);
  /** What the last press leads to, brought in once it is drawn. */
  const [leadTo, setLeadTo] = useState<{ id: string } | null>(null);
  useEffect(() => {
    if (leadTo) bringIn(leadTo.id);
  }, [leadTo]);
  /** The tapped player, and where: one of yours stands in the squad and the list both, and his card opens where he was tapped. */
  const [tapped, setTapped] = useState<{ id: string; on: "squad" | "list" } | null>(picked ? { id: picked.id, on: "list" } : null);
  const tappedOn = (on: "squad" | "list") => (tapped?.on === on ? tapped.id : null);
  /** The list as it opens: on the picked player's role, else the sold one's. A confirm puts it back on All roles. */
  const [filters, setFilters] = useFilters(firstFilters(props.players, picked?.role ?? roleFilterFor(squad, props.initialPlan ?? EMPTY_PLAN, rules.minPerRole)), props.teams);
  const [sending, setSending] = useState(false);
  const [asking, setAsking] = useState<string | null>(props.asking ?? null);
  const { toast, say } = useToast();

  const all = moves(squad, plan);
  const done = all.filter(isMade);
  const made = done.length;
  const hit = pendingHit(rules, made);
  const costs = costWords(hit, rules.hitPoints);
  const bank = bankNow(squad, plan, rules.bank);
  const holders = holdersOf(squad, plan);
  const card = tapped ? [...squad, ...props.players].find((p) => p.id === tapped.id) : undefined;
  const bought = new Set(done.map((m) => m.in.id));
  const isNew = (holder: SlotHolder) => !holder.empty && bought.has(holder.player.id);
  /** A tap opens a player's card; a second tap on him shuts it. */
  const tap = (id: string, on: "squad" | "list") => setTapped(tappedOn(on) === id ? null : { id, on });

  /** A step taken: the plan after it, or why not, said where it was pressed. The list moves to the role now to fill. */
  const take = (step: Step, who: string, slot?: SquadSlot) => {
    setWarned(step.refused ? { for: madeFor, id: who, slot, text: step.toast } : null);
    if (step.plan === plan) return false;
    setJust(null);
    announce(step.toast);
    const role = roleFilterFor(squad, step.plan, rules.minPerRole);
    if (step.plan.replacing !== plan.replacing || role !== roleFilterFor(squad, plan, rules.minPerRole)) setFilters({ ...filters, search: "", role });
    setPlan(step.plan);
    setTapped(null);
    return true;
  };
  const show = (slot: SquadSlot) => setLeadTo({ id: slotId(slot) });
  /** `× Sell`, on his row in the squad, in the list or on his card. The list over the page already, it leads to who is
   *  leaving, over its rows, as his place in the squad is behind it. */
  const sell = (slot: SquadSlot) => {
    if (!take(remove(squad, plan, slot), (inSlot(squad, plan, slot) ?? outOf(squad, slot)).id)) return;
    if (wrapped && choosing) return setLeadTo({ id: LEAVING_ID });
    setChoosing(true);
    show(slot);
  };
  const putBack = (slot: SquadSlot) => {
    if (!take(restore(squad, plan, slot, rules), outOf(squad, slot).id, slot)) return;
    setChoosing(false);
    show(slot);
  };
  /** One swap dropped from the foot. His row is brought into view either way: it says why where the rules refuse it. */
  const drop = (slot: SquadSlot) => {
    take(undoSwap(squad, plan, slot, rules), outOf(squad, slot).id, slot);
    setChoosing(false);
    show(slot);
  };
  const buy = (p: ListPlayer) => {
    const into = plan.replacing;
    if (!take(add(squad, plan, p, rules), p.id)) return;
    setChoosing(false);
    if (into) show(into);
  };
  /** The list put away: its search and its warnings go with it. One of yours tapped in it is tapped in the squad. */
  const close = () => {
    setChoosing(false);
    if (tapped && slotHolding(squad, plan, tapped.id)) setTapped({ ...tapped, on: "squad" });
    setWarned(null);
    setFilters({ ...filters, search: "" });
  };
  /** An empty slot tapped, or the main key: the list fills it, on its sold player's role. */
  const fill = (slot: SquadSlot) => {
    const next = { ...plan, replacing: slot };
    setPlan(next);
    setWarned(null);
    setFilters({ ...filters, search: "", role: roleFilterFor(squad, next, rules.minPerRole) });
    setChoosing(true);
    if (!wrapped) setLeadTo({ id: SEARCH_ID });
  };
  /** The card's one key: `× Sell` for one of the nine, `Put back` for one whose slot stands empty, `+ Buy` for anyone else. */
  const cardKey = (p: ListPlayer): { does: CardKey; onKey: () => void } => {
    const slot = slotHolding(squad, plan, p.id);
    if (slot) return { does: "sell", onKey: () => sell(slot) };
    const own = squad.find((one) => one.id === p.id)?.slot;
    if (own && inSlot(squad, plan, own) === null) return { does: "putBack", onKey: () => putBack(own) };
    return { does: "buy", onKey: () => buy(p) };
  };
  /** With nobody sold any more, the list is back on every role. */
  const showEveryRole = () => setFilters({ ...filters, search: "", role: roleFilterFor(squad, EMPTY_PLAN, rules.minPerRole) });
  /** The deadline, or a confirm from another page, cleared the plan while the list was filling a place. */
  const cutShort = planned.for !== madeFor && planned.plan.replacing !== null;
  const onCutShort = useEffectEvent(showEveryRole);
  useEffect(() => {
    if (cutShort) onCutShort();
  }, [cutShort]);
  const clear = () => {
    setPlan(EMPTY_PLAN);
    setWarned(null);
    setChoosing(false);
    setTapped(null);
  };
  const reset = () => {
    if (all.length > 0) showEveryRole();
    clear();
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
    const sent = done.map((m) => ({ out: m.out.id, in: m.in.id }));
    const confirmed = await send(props.onConfirm?.(sent, lineupIds(squad, plan)) ?? DONE);
    setReviewing(false);
    if (!confirmed) return;
    clear();
    setLeadTo(null);
    announce(WORDS.confirmed);
    setFilters(firstFilters(props.players, roleFilterFor(squad, EMPTY_PLAN, rules.minPerRole)));
    setJust({ title: WORDS.confirmed, moves: done, cost: costs });
  };
  /** Undo clears the changes not confirmed yet too (spec/03). */
  const undo = (id: string) => {
    reset();
    void send(props.onUndo?.(id) ?? DONE).then((undone) => setJust(undone ? { title: WORDS.undone, moves: [] } : null));
  };
  /** The week's confirms, opened and brought into the window. */
  const showConfirmed = () => {
    setConfirmsOpen(true);
    setLeadTo({ id: CONFIRMED_ID });
  };
  /** A buff gone through is the next step: the just-confirmed block goes with it; a refused one leaves it. */
  const playBuff = async (name: string) => {
    if (await send(props.onPlayBuff?.(name) ?? DONE)) setJust(null);
    setAsking(null);
  };
  /** Not past the deadline: next week starts clean. */
  const justNow = deadline.passed ? null : just;
  const now = props.now?.();
  const shut = props.shut && (props.shut.until === null || now === undefined || now < props.shut.until) ? props.shut.why : undefined;
  /** Confirm is locked, whatever is planned. */
  const locked = deadline.passed ? (props.nextDeadline === null ? WORDS.passed : WORDS.loading) : shut;
  const block = locked ?? reviewBlock(squad, plan, rules);
  const withSeries = props.withSeries ?? ((_, draw) => draw(undefined));
  const cardOf = (p: ListPlayer) => withSeries(p, (series) => <TransferCard player={p} facts={props.cards[p.id]} series={series} thisWeek={fixtures[p.team]?.length ?? 0} {...cardKey(p)} />);
  /** One of the nine still in the squad as his card has him there, with what he sells for and cost; anyone else as the list has him. */
  const yoursOr = (p: ListPlayer) => (slotHolding(squad, plan, p.id) && squad.find((one) => one.id === p.id)) || p;
  const squadProps = { holders, fixtures, tapped: tappedOn("squad"), cardOf: (holder: SlotHolder) => cardOf(holder.player), isNew, onShow: (holder: SlotHolder) => tap(holder.player.id, "squad"), onSell: sell, onFill: fill, onBack: putBack, inPlay: plan.replacing, warned: warning?.slot ? { slot: warning.slot, text: warning.text } : null, outName: (slot: SquadSlot) => outOf(squad, slot).name };
  /** The slot still to fill: the one the list is on, else the first left empty. */
  const empty = all.filter((m) => m.in === null).map((m) => m.out.slot);
  const next = empty.find((slot) => slot === plan.replacing) ?? empty[0];
  const over = bank !== null && bank < 0 ? overBy(formatWon(-bank)) : undefined;
  /** The next buy takes a hit: said before it is made. */
  const costsNext = next !== undefined && !rules.unlimited && made >= rules.freeTransfers ? nextCosts(hitPts(rules.hitPoints)) : undefined;
  /** Why a player can't go into the open slot, money apart, before he is tried. */
  const refusedWhy = (p: ListPlayer) => {
    if (next === undefined) return undefined;
    const step = add(squad, plan, p, rules);
    return step.refused ? step.toast : undefined;
  };
  const own = ownConfirms(props.confirms);
  const latest = newestFirst(own)[0];
  const weekHit = sum(own.map((c) => c.hit));
  const free = freeShown(rules, freeLeft(rules, made));
  const cost = hit > 0 ? hitPts(hit) : undefined;
  /** The role an empty slot has to take: none where any player will do. */
  const needsOf = (slot: SquadSlot) => roleNeeded(squad, plan, slot, rules.minPerRole);
  const needs = next !== undefined && empty.length === 1 ? needsOf(next) : undefined;
  /** The tapped player's row in a phone's foot, in his card's place. */
  const tappedCard = card ? { player: card, ...cardKey(card) } : undefined;

  return (
    <PageFrame wide screen="transfers" active="transfers" account={props.account}>
      <DeadlineHead title={WORDS.title} week={props.week} local={deadline.local} countdown={deadline.countdown} wide>
        <ArrowLink go={{ to: PATHS.priceChanges }}>{WORDS.priceChanges}</ArrowLink>
      </DeadlineHead>
      <div className="page-frame__body transfers__work">
        <div className="transfers__stage">
          {justNow && (
            <JustDone key={justNow.title} {...justNow} onUndo={justNow.moves.length > 0 && latest && !latest.keeps ? () => undo(latest.id) : undefined} onClose={() => setJust(null)} />
          )}
          <div className={cx("transfers__top", props.buffs?.some(({ state }) => state.kind === "on") && "transfers__top--on")}>
            <Money bank={bank} free={free} hit={hit} />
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
          <Squad
            week={props.week}
            ahead={ahead}
            tool={fixturesKey}
            {...squadProps}
            needsOf={needsOf}
            title={`${props.week} lineup`}
            after={
              <button type="button" className="transfers__band-key key-bare" onClick={() => setChoosing(true)}>
                {WORDS.allPlayers} ›
              </button>
            }
          />
        </div>
        <SideOver open={choosing} label={WORDS.players} onClose={close} className="transfers__side">
          <PlayerList
            {...props}
            ahead={ahead}
            tool={fixturesKey}
            plan={plan}
            filters={filters}
            warned={warning}
            bank={bank}
            free={free}
            cost={cost ?? 0}
            costs={costsNext}
            over={over}
            refusedWhy={refusedWhy}
            tapped={tappedOn("list")}
            cardOf={(p) => cardOf(yoursOr(p))}
            onClose={close}
            onBack={putBack}
            onFilters={setFilters}
            onShow={(p) => tap(p.id, "list")}
            onBuy={buy}
            onSell={sell}
          />
        </SideOver>
        {props.confirms.length > 0 && (
          <div className="transfers__under" id={CONFIRMED_ID}>
            <Confirmed confirms={props.confirms} hitPoints={rules.hitPoints} sending={sending} open={confirmsOpen} onOpen={setConfirmsOpen} onUndo={undo} />
          </div>
        )}
      </div>
      {/* Just confirmed, the block over the squad says it all. */}
      {!(justNow && all.length === 0) && (
        <Foot
          // A new set of swaps starts shut.
          key={`${madeFor}${all.length === 0}`}
          draft={all}
          bank={bank}
          cost={cost}
          over={over}
          idle={
            all.length > 0 ? (
              locked
            ) : block === WORDS.noChanges && own.length > 0 ? (
              <button type="button" className="transfers__so-far key-bare hover-line" onClick={showConfirmed}>
                {toConfirmed(sum(own.map((c) => c.moves.length)), costLabel(weekHit))}
              </button>
            ) : (
              block
            )
          }
          tapped={tappedCard && <TransferFoot {...tappedCard} />}
          needsOf={needsOf}
          onChoose={fill}
          onDrop={drop}
          reset={
            <button type="button" className={cx("transfers__reset key-bare hover-line", all.length === 0 && "transfers__reset--idle")} onClick={reset}>
              {WORDS.reset}
            </button>
          }
        >
          {next ? (
            <MainAction wide tall onClick={() => fill(next)}>
              {empty.length > 1 ? chooseSome(empty.length) : chooseA(needed(needs))}
            </MainAction>
          ) : (
            <MainAction wide tall disabledReason={block === undefined ? undefined : ""} onClick={() => setReviewing(true)}>
              {made > 0 ? reviewThese(made) : WORDS.review}
            </MainAction>
          )}
        </Foot>
      )}
      {/* A sale or a buy not yet confirmed asks before the page is left (spec/12). */}
      <LeaveGuard unsaved={all.length > 0 && !props.keptForLogIn} backTaken={wrapped && choosing} />
      {reviewing && (
        <ConfirmSheet
          transfers={done}
          captains={captainMoves(squad, plan)}
          figures={{
            hit,
            extra: hit / rules.hitPoints,
            free: rules.unlimited ? null : { from: rules.freeTransfers, to: freeLeft(rules, made) },
            buff: props.buffs?.find((b) => b.state.kind === "on")?.name,
            bankFrom: rules.bank,
            bankTo: bank,
          }}
          week={props.week}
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
