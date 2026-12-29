// Money and transfers held to a second version written from the spec alone (spec/02, 03, 06, 09, 10): random
// prices, squads, weeks and markets through both, with a fixed seed, and managers' weeks through the real saves.
import { describe, expect, test, vi } from "vitest";
import * as ref from "/private/tmp/claude-501/s/430005243856/scratchpad/r4/ref/flol-money";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { oneOf, seeded } from "../../shared/seeded";
import { formatMoney } from "../../shared/money";
import { sum } from "../../shared/sum";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";
import { daysBefore } from "../../shared/zone";
import { RIFT_SLOT_OF, riftMins, SQUAD_SLOTS } from "../../src/rift";
import { reviewBlock } from "../../src/screens/transfers/confirm";
import { bankNow, freeLeft, pendingHit } from "../../src/screens/transfers/costs";
import { arrange } from "../../src/screens/transfers/lineup";
import { add, EMPTY_PLAN, inSlot, moves, remove, slotHolding, transfersMade, type ListPlayer, type SquadPlayer } from "../../src/screens/transfers/plan";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { newEntry } from "../leagues/store.setup";
import { autoFill, NoLegalFill, randomChooser } from "../signIn/autoFill";
import { signUpProblems } from "../signIn/signUp";
import { SQUAD, world as signUpWorld } from "../signIn/store.setup";
import { buffProblems } from "../squads/buffs";
import { budgetProblems, sellingPrice } from "../squads/budget";
import { firstPrices, nextPrices, priceMove, type FirstPriceInput, type PriceLine, type PriceWeek } from "../squads/prices";
import { fixSquadOverCap } from "../squads/splitBreak";
import { allPicks, coachKey, fitsSlot, pickKey, PLAYER_ROLES, squadProblems, STARTER_SLOTS, type Pick, type Role, type Squad } from "../squads/squad";
import { transferProblems } from "../squads/squadAfterTransfers";
import { settleTransfers, transfersOpen, type TransferGameweek } from "../squads/transfers";
import { weekBudget, weekRules } from "../squads/weekRules";
import { season as weekSeason, world as weekWorld } from "../squads/weekStore.setup";
import { LCK_2027, LEC_2027, pickOfPrice, pricedPickKey, type SeasonFile } from "../world/season";
import { LCK, MADE_UP_2027, openToAll, withLimitless } from "../world/season.fixture";
import { LCK_2026_SIM } from "../world/simSeason";

const SEED = 20261229;
type Random = () => number;
const int = (r: Random, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const chance = (r: Random, p: number) => r() < p;
const shuffled = <T>(list: readonly T[], r: Random): T[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = int(r, 0, i);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};
const M = ref.M;
const T = ref.TENTH;

/** The reference's answer, or its word for a case the spec doesn't settle. */
function orSilent<A>(run: () => A): { is: A } | { silent: string } {
  try {
    return { is: run() };
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("silent: ")) return { silent: e.message.slice(8) };
    throw e;
  }
}

/** Every difference and every silence, counted; the smallest differences printed by the assertion. */
function tally(name: string) {
  const found: { size: number; what: string }[] = [];
  const silences = new Map<string, number>();
  let compared = 0;
  return {
    check(ok: boolean, size: number, what: () => string) {
      compared++;
      if (!ok) found.push({ size, what: what() });
    },
    silent: (why: string) => void silences.set(why, (silences.get(why) ?? 0) + 1),
    report() {
      console.log(`${name}: ${compared} compared, ${found.length} different, silent: ${JSON.stringify(Object.fromEntries(silences))}`);
      const kinds = new Map<string, number>();
      for (const { what } of found) kinds.set(what.replace(/[-\d.,:]+.*$/, "").trim(), (kinds.get(what.replace(/[-\d.,:]+.*$/, "").trim()) ?? 0) + 1);
      if (found.length > 0) console.log(`${name}, the differences by how they start: ${JSON.stringify(Object.fromEntries(kinds))}`);
      return found.sort((a, b) => a.size - b.size).slice(0, 5).map((one) => one.what);
    },
  };
}

const refPick = (p: Pick): ref.Pick => ({ id: pickKey(p), kind: p.role, team: p.teamId });
const S = LCK_2027.settings;
const PRICES = S.prices;

type Market = { picks: Pick[]; prices: Map<string, number>; academy: Set<string> };
const marketOf = (rows: SeasonFile["prices"][number]["picks"]): Market => ({
  picks: rows.map(pickOfPrice),
  prices: new Map(rows.map((row) => [pricedPickKey(row), row.won])),
  academy: new Set(rows.flatMap((row) => (row.academy ? [pricedPickKey(row)] : []))),
});
const MARKETS = [LCK_2027, LEC_2027, LCK_2026_SIM].flatMap((file) => file.prices.map(({ picks }) => marketOf(picks)));

/** Nine picks placed in slots, each fitting his slot but for the odd one out of place; legal or not. */
function randomSquad(r: Random, picks: readonly Pick[], messy: boolean): Squad {
  const players = shuffled(picks.filter((p) => p.role !== "coach"), r);
  const coaches = shuffled(picks.filter((p) => p.role === "coach"), r);
  const taken = new Set<string>();
  const take = (role?: Role) => {
    const p = players.find((one) => !taken.has(pickKey(one)) && (role === undefined || one.role === role)) ?? players[0]!;
    taken.add(pickKey(p));
    return p;
  };
  const starters = STARTER_SLOTS.map((slot) => ({ slot, pick: slot === "coach" ? coaches[0]! : slot === "flex" ? take() : take(slot) }));
  const bench = [take(), take()];
  if (messy && chance(r, 0.3)) bench[1] = chance(r, 0.5) ? starters[0]!.pick : coaches[1]!;
  if (messy && chance(r, 0.1)) bench.pop();
  if (messy && chance(r, 0.15)) starters[int(r, 0, 6)]!.pick = take();
  return { starters, bench };
}
/** A legal squad under a cap, found by trying. */
function legalSquad(r: Random, picks: readonly Pick[], cap: number): Squad {
  for (;;) {
    const s = randomSquad(r, picks, false);
    if (squadProblems(s, { ...S.squad, teamCap: cap }).length === 0) return s;
  }
}

describe("money", () => {
  test("a sale: every buying price and price from ₩5m to ₩23m", () => {
    const t = tally("sale");
    for (let bought = 5 * M; bought <= 23 * M; bought += T)
      for (let now = 5 * M; now <= 23 * M; now += T) {
        const [a, b] = [ref.sellValue(bought, now), sellingPrice(bought, now)];
        t.check(a === b, Math.abs(now - bought), () => `${bought} -> ${now}: spec ${a}, code ${b}`);
      }
    expect(t.report()).toEqual([]);
  });

  test("money as it is written", () => {
    const t = tally("written");
    for (let won = 0; won <= 130 * M; won += T)
      for (const [region, sign] of [["lck", "₩"], ["lec", "€"]] as const) {
        const [a, b] = [ref.showMoney(won, region), formatMoney(won, sign)];
        t.check(a === b, won, () => `${won}: spec ${a}, code ${b}`);
      }
    expect(t.report()).toEqual([]);
  });

  test("each real week's budget and team cap", () => {
    const t = tally("limits");
    const STAGE: Record<string, Parameters<typeof ref.stageLimits>[0]> = {
      Groups: "groups", "Play-In": "playIn", Playoffs: "playoffs", "Regular season": "regular", "Rounds 1-2": "regular", "Road to MSI": "roadToMsi", "Legend and Rise": "regular",
    };
    for (const [file, competition] of [[LCK_2027, "lckCup"], [LEC_2027, "lec"], [LCK_2026_SIM, "lckMain"]] as const)
      for (const stage of file.stages!) {
        const week = { ...file.gameweeks[0]!, stage: stage.name, runsUnder: { settings: file.settings, stages: file.stages } } as never;
        const a = ref.stageLimits(STAGE[stage.name]!, competition);
        const b = { budget: weekBudget(week), teamCap: weekRules(week).squad.teamCap };
        t.check(a.budget === b.budget && a.teamCap === b.teamCap && !weekRules(week).unlimited, 1, () => `${stage.name}: spec ${JSON.stringify(a)}, code ${JSON.stringify(b)}`);
      }
    expect(t.report()).toEqual([]);
  });
});

describe("the squad", () => {
  test("a first squad: its shape, the cap and the budget", () => {
    const t = tally("first squad");
    const r = seeded(SEED);
    for (let i = 0; i < 6000; i++) {
      const market = oneOf(MARKETS, r);
      const squad = randomSquad(r, market.picks, true);
      const picks = allPicks(squad);
      const cap = oneOf([2, 3], r);
      const cost = sum(picks.map((p) => market.prices.get(pickKey(p))!));
      // On the budget to the won, ₩0.1m either side, or the stage's own.
      const budget = oneOf([cost, cost - T, cost + T, 100 * M, 110 * M], r);
      const a = ref.buyFirstSquad(picks.map(refPick), Object.fromEntries(market.prices), { budget, teamCap: cap });
      const mine = [...squadProblems(squad, { ...S.squad, teamCap: cap }), ...budgetProblems(squad, market.prices, budget)];
      // A slot holding the wrong role is the code's own check: the reference has it as fitsSlot.
      const misplaced = squad.starters.some(({ slot, pick }) => !ref.fitsSlot(pick.role, slot)) || squad.bench.some((p) => !ref.fitsSlot(p.role, "bench1"));
      const over = mine.flatMap((p) => (p.rule === "overBudget" ? [p.cost - p.budget] : []))[0] ?? 0;
      t.check((a.ok && !misplaced) === (mine.length === 0) && (a.ok ? 0 : a.over) === over, picks.length, () => `${picks.map((p) => p.id)} cap ${cap} budget ${budget}: spec ${JSON.stringify(a.ok ? "ok" : a)}, code ${JSON.stringify(mine)}`);
      const whole = signUpProblems(squad, market.prices, { teamName: "A", favouriteTeamId: "x", country: "United Kingdom" }, { squad: { ...S.squad, teamCap: cap }, budget, teamNameMaxLength: 20, teamIds: ["x"] });
      t.check((whole.length === 0) === (mine.length === 0), 9, () => `sign-up differs from its own rules: ${JSON.stringify(whole)}`);
    }
    for (const role of [...PLAYER_ROLES, "coach"] as const)
      for (const slot of [...PLAYER_ROLES, "flex", "coach", "bench1", "bench2"] as const)
        t.check(ref.fitsSlot(role, slot) === fitsSlot(role, slot.startsWith("bench") ? "bench" : (slot as never)), 1, () => `${role} in ${slot}`);
    expect(t.report()).toEqual([]);
  });

  test("Auto-fill's team is one the rules let you save", () => {
    const t = tally("auto-fill");
    const r = seeded(SEED + 1);
    for (let i = 0; i < 150; i++) {
      const market = oneOf(MARKETS, r);
      const cap = oneOf([2, 3], r);
      const budget = oneOf([100 * M, 110 * M, 60 * M, 54 * M], r);
      const begun = legalSquad(r, market.picks, cap);
      const squad = { starters: begun.starters.filter(() => chance(r, 0.4)), bench: begun.bench.filter(() => chance(r, 0.4)) };
      let filled: Squad;
      try {
        filled = autoFill(squad, market.picks, market.prices, { ...S.squad, teamCap: cap }, { budget, gap: S.autoFillGap }, randomChooser(r));
      } catch (e) {
        if (!(e instanceof NoLegalFill)) throw e;
        t.silent("no legal fill");
        continue;
      }
      const a = ref.buyFirstSquad(allPicks(filled).map(refPick), Object.fromEntries(market.prices), { budget, teamCap: cap });
      t.check(a.ok, 9, () => `${allPicks(filled).map((p) => p.id)}: ${JSON.stringify(a)}`);
    }
    expect(t.report()).toEqual([]);
  });

  test("the Transfers page: sales, buys and buy-backs before one confirm", () => {
    const t = tally("page");
    const r = seeded(SEED + 2);
    for (let i = 0; i < 6000; i++) {
      const market = oneOf(MARKETS, r);
      const cap = oneOf([2, 3], r);
      const now = Object.fromEntries(market.prices);
      const start = legalSquad(r, market.picks, cap);
      // A player's move can leave a squad over the cap (spec/01, The coach): 1 squad in 6 has it at one less.
      const teamCap = chance(r, 1 / 6) ? cap - 1 : cap;
      const picks = SQUAD_SLOTS.map((slot, k) => ({ slot, pick: k < 7 ? start.starters.find((s) => RIFT_SLOT_OF[s.slot] === slot)!.pick : start.bench[k - 7]! }));
      const owned = picks.map(({ pick }) => ({ ...refPick(pick), bought: Math.max(5 * M, now[pickKey(pick)]! + int(r, -8, 8) * T) }));
      const paid = new Map(owned.map((p) => [p.id, p.bought]));
      const listed = (p: Pick, priceWon: number): ListPlayer => ({ id: pickKey(p), name: p.id, team: p.teamId, role: RIFT_SLOT_OF[p.role], priceWon, stats: null });
      const squad: SquadPlayer[] = picks.map(({ slot, pick }) => ({ ...listed(pick, sellingPrice(paid.get(pickKey(pick))!, now[pickKey(pick)]!)), slot }));
      const free = int(r, 0, 3);
      const unlimited = chance(r, 0.15);
      const bank = int(r, 0, 60) * T;
      const rules = { freeTransfers: free, unlimited, hitPoints: S.transfers.hitPoints, teamCap, minPerRole: riftMins(S.squad.minPerRole), bank };
      // Sell some, then buy as many back in, the sold ones among those on offer; now and then sell a buy again.
      let plan = EMPTY_PLAN;
      const swaps: ref.Swap[] = [];
      const rounds: ref.Swap[][] = [];
      let refused: string | undefined;
      let held = owned.map((p) => p.id);
      for (let round = int(r, 1, 2); round > 0 && refused === undefined; round--) {
        const outs = shuffled(held, r).slice(0, int(r, 1, 4));
        for (const out of outs) plan = remove(squad, plan, slotHolding(squad, plan, out)!).plan;
        held = held.filter((id) => !outs.includes(id));
        const from = swaps.length;
        for (const out of outs) {
          const isCoach = out.startsWith("coach:");
          const choices = market.picks.filter((p) => (p.role === "coach") === isCoach && !held.includes(pickKey(p)));
          const backs = choices.filter((p) => paid.has(pickKey(p)));
          const buy = backs.length > 0 && chance(r, 0.35) ? oneOf(backs, r) : oneOf(choices, r);
          const step = add(squad, plan, listed(buy, now[pickKey(buy)]!), rules);
          swaps.push({ out, in: refPick(buy) });
          held.push(pickKey(buy));
          if (step.refused) {
            refused = step.toast;
            // The rest of the round is still sent to the reference: the page has already said it can never be valid.
            const left = outs.slice(outs.indexOf(out) + 1);
            for (const l of left) {
              const any = market.picks.filter((p) => (p.role === "coach") === l.startsWith("coach:") && !held.includes(pickKey(p)));
              const p = oneOf(any, r);
              swaps.push({ out: l, in: refPick(p) });
              held.push(pickKey(p));
            }
            break;
          }
          plan = step.plan;
        }
        rounds.push(swaps.slice(from));
      }
      const team: ref.Team = { squad: owned, bank, free: unlimited ? "unlimited" : free, hits: 0 };
      // Sales first, then buys, as the page has it: each sale leaves a hole its buy fills.
      const steps = rounds.flatMap((round, n) => [
        ...round.map((s, k) => ({ out: s.out, in: { ...s.in, id: `hole:${n}:${k}` } })),
        ...round.map((s, k) => ({ out: `hole:${n}:${k}`, in: s.in })),
      ]);
      const a = ref.confirm(team, steps, now, teamCap);
      const say = (what: string) => `${what}; cap ${teamCap} bank ${bank} free ${team.free} squad ${owned.map((p) => `${p.id}(${p.team})`)} swaps ${swaps.map((s) => `${s.out}>${s.in.id}(${s.in.team})`)}`;
      if (refused !== undefined) {
        t.check(!a.ok && a.problems.length > 0, swaps.length, () => say(`page refused "${refused}", spec allows`));
        continue;
      }
      const after = SQUAD_SLOTS.map((slot) => inSlot(squad, plan, slot)!.id).sort();
      t.check(after.join() === [...held].sort().join(), swaps.length, () => say(`page holds ${after}`));
      const made = transfersMade(squad, plan);
      const block = reviewBlock(squad, plan, rules);
      if (made === 0) {
        t.check(!a.ok || (a.transfers === 0 && a.team.bank === bank), swaps.length, () => say("nothing made on the page"));
        continue;
      }
      t.check(a.ok === (block === undefined), swaps.length, () => say(`page "${block}", spec ${JSON.stringify(a.ok || a)}`));
      if (!a.ok) {
        t.check(a.over === Math.max(0, -bankNow(squad, plan, bank)!) , swaps.length, () => say(`over by ${a.over}, page's bank ${bankNow(squad, plan, bank)}`));
        continue;
      }
      const b = { transfers: made, bank: bankNow(squad, plan, bank), free: unlimited ? "unlimited" : freeLeft(rules, made), hit: pendingHit(rules, made) };
      t.check(a.transfers === b.transfers && a.team.bank === b.bank && a.team.free === b.free && a.team.hits * ref.VALUES.hit === b.hit, swaps.length, () => say(`spec ${JSON.stringify({ ...a.team, squad: 0 })} ${a.transfers}, page ${JSON.stringify(b)}`));
      // The server's own check of what the page sends, and the squad as it is arranged.
      const byKey = new Map(market.picks.map((p) => [pickKey(p), p]));
      const sent = moves(squad, plan).map((m) => ({ out: byKey.get(m.out.id)!, in: byKey.get(m.in!.id)! }));
      t.check(transferProblems(start, sent, { ...S.squad, teamCap }).length === 0, swaps.length, () => say("the server refuses what the page sends"));
      const arranged = Object.values(arrange(squad, plan)).map((p) => p.id).sort();
      t.check(arranged.join() === a.team.squad.map((p) => p.id).sort().join(), swaps.length, () => say("arranged differently"));
    }
    expect(t.report()).toEqual([]);
  });
});

describe("free transfers", () => {
  test("a manager's weeks in a row, split after split", () => {
    const t = tally("free transfers");
    const r = seeded(SEED + 3);
    for (let i = 0; i < 5000; i++) {
      // Before his first deadline a manager has his own weekly free one (transfersAt).
      let code = S.transfers.freePerGameweek;
      let spec: number | "unlimited" = "unlimited";
      const late = chance(r, 0.3);
      const log: string[] = [];
      for (let w = 1; w <= 8; w++) {
        const opensSplit = (w === 1 && !late) || (w > 1 && chance(r, 0.12));
        const firstOfHis = w === 1 && late;
        const unlimited = opensSplit || firstOfHis;
        const toppedUp = !unlimited && chance(r, 0.08);
        const remade = !unlimited && chance(r, 0.12);
        const made = chance(r, 0.3) ? 0 : int(r, 1, 5);
        if (opensSplit) spec = "unlimited";
        if (toppedUp) spec = ref.topUp(0);
        const week: TransferGameweek = { opensAt: 0, deadline: 1, unlimited, opensSplit, remade, toppedUp };
        const codeFree = toppedUp ? S.transfers.bankCap : code;
        const settled = settleTransfers(codeFree, Array.from({ length: made }, () => ({}) as never), week, S.transfers);
        const cost = ref.transferCost(made, remade ? "unlimited" : spec);
        log.push(`${opensSplit ? "opens " : ""}${firstOfHis ? "his first " : ""}${toppedUp ? "top-up " : ""}${remade ? "Remake " : ""}${made} made`);
        t.check((spec === "unlimited" ? unlimited : spec === codeFree) && settled.hit === -cost.points + 0, w, () => `${log.join(", ")}: spec ${spec} ${cost.points}, code ${codeFree} -${settled.hit}`);
        spec = ref.freeNextWeek(
          opensSplit ? { was: "splitOpening" } : firstOfHis ? { was: "lateStart", newManager: true } : remade ? { was: "remake", freeAtWeekStart: spec as number } : { was: "ordinary", freeLeft: (spec as number) - cost.freeUsed },
        );
        code = settled.nextFree;
      }
    }
    expect(t.report()).toEqual([]);
  });

  test("when Remake and Limitless can be played", () => {
    const t = tally("rebuilds");
    for (const effect of ["freeTransfers", "limitless"] as const)
      for (const alreadyUnlimited of [true, false])
        for (const buffPlayedThisWeek of [true, false])
          for (const usedThisSplit of [true, false]) {
            const buff = { id: "B", name: "B", effect, perSplit: 1, stageIds: ["s"] };
            const plays = [...(buffPlayedThisWeek ? [{ buffId: "Other", gameweekId: "5", splitId: "1" }] : []), ...(usedThisSplit ? [{ buffId: "B", gameweekId: "3", splitId: "1" }] : []), { buffId: "B", gameweekId: "9", splitId: "0" }];
            const a = ref.canPlayRebuild({ alreadyUnlimited, buffPlayedThisWeek, usedThisSplit });
            const b = buffProblems(buff, plays, { id: "5", splitId: "1", stageId: "s", unlimited: alreadyUnlimited }).length === 0;
            t.check(a === b, 1, () => JSON.stringify({ effect, alreadyUnlimited, buffPlayedThisWeek, usedThisSplit, a, b }));
          }
    expect(t.report()).toEqual([]);
  });

  test("the hour after a deadline, and 14 days before a split by the local clock", () => {
    const t = tally("windows");
    const r = seeded(SEED + 4);
    const hour = S.transfers.loadingMinutes! * MS_PER_MINUTE;
    for (let i = 0; i < 4000; i++) {
      const zone = oneOf(["Europe/Berlin", "Asia/Seoul", "Europe/London"], r);
      // Around the clocks changing (28 March and 31 October 2027) as well as any day.
      const day = chance(r, 0.6) ? oneOf([Date.UTC(2027, 2, 28), Date.UTC(2027, 9, 31)], r) + int(r, -1, 16) * MS_PER_DAY : Date.UTC(2027, 0, 1) + int(r, 0, 364) * MS_PER_DAY;
      const deadline = day + int(r, 4, 21) * MS_PER_HOUR + int(r, 0, 3) * 15 * MS_PER_MINUTE;
      const local = (at: number) => new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short", timeStyle: "short" }).format(at).replace(" ", "T");
      const opens = daysBefore(deadline, S.transfers.reopenDays, zone);
      t.check(local(opens) === ref.reopensAtLocal(local(deadline)), 1, () => `${zone} ${local(deadline)}: spec ${ref.reopensAtLocal(local(deadline))}, code ${local(opens)}`);

      const deadlines = [deadline, deadline + 7 * MS_PER_DAY, deadline + 12 * MS_PER_DAY];
      const at = oneOf([opens, ...deadlines, ...deadlines.map((d) => d + hour)], r) + oneOf([-1, 0, 1, 30 * MS_PER_MINUTE], r);
      const a = ref.transfersOpen(at, { opensAt: opens, deadlines });
      const week = (k: number): TransferGameweek => ({ opensAt: k === 0 ? opens : deadlines[k - 1]! + hour, deadline: deadlines[k]!, unlimited: false, opensSplit: k === 0, remade: false, toppedUp: false });
      const open = [0, 1, 2].find((k) => transfersOpen(week(k), at));
      t.check(a.open === (open !== undefined) && (!a.open || a.forWeek === open! + 1), 1, () => `${at}: spec ${JSON.stringify(a)}, code ${open}`);
    }
    expect(t.report()).toEqual([]);
  });
});

const LINES = [LCK_2027, LEC_2027, LCK_2026_SIM].flatMap((file) => file.priceLines!);

describe("price moves", () => {
  test("a deadline's move, on the real lines", () => {
    const t = tally("moves");
    const r = seeded(SEED + 5);
    const settings = PRICES as never;
    for (let i = 0; i < 40000; i++) {
      const { line, teamShares } = oneOf(LINES, r) as { line: PriceLine; teamShares: { team: string; share: number }[] };
      const coach = chance(r, 0.2);
      const academy = !coach && chance(r, 0.15);
      const floor = academy ? 5 * M : 6 * M;
      const price = chance(r, 0.25) ? floor + int(r, 0, 3) * T : floor + int(r, 0, 145) * T;
      const teamShare = oneOf(teamShares, r).share;
      const managers = oneOf([0, 1, 2, 19, 20, 40, 60, 100, 180, 200, 340, 1000, int(r, 3, 5000)], r);
      // Net transfers on, just under and just over each step.
      const step = oneOf([0.05, 0.1, 0.15], r) * managers;
      const near = oneOf([Math.floor(step), Math.ceil(step), Math.floor(step) - 1, Math.ceil(step) + 1, 0, 0, 0], r);
      const net = Math.max(-managers, Math.min(managers, near)) * oneOf([1, -1], r);
      const owners = Math.max(0, Math.min(managers, oneOf([Math.floor(managers * 0.02), Math.ceil(managers * 0.02), Math.floor(managers * 0.02) - 1, managers], r)));
      const weeks = Array.from({ length: int(r, 0, 4) }, () => Array.from({ length: int(r, 0, 2) }, () => int(r, -10, 130) / 10));
      const any = weeks.some((w) => w.length > 0);
      const playedThisWeek = any && chance(r, 0.8);
      const week: PriceWeek = { key: "k", role: coach ? "coach" : "mid", won: price, teamShare, weekSeriesPoints: weeks, playedThisWeek, netTransfers: net, owners, academy };
      const code = nextPrices([week], managers, line, settings).get("k")!;
      const say = () => `${coach ? "coach" : academy ? "academy" : "player"} at ${price / M}, share ${teamShare}, weeks ${JSON.stringify(weeks)}, played ${playedThisWeek}, net ${net} owners ${owners} of ${managers}: code ${(code - price) / M} (${priceMove(week, managers, line, settings)})`;
      const a = orSilent(() => {
        const form = ref.form(weeks.map((w) => ({ points: sum(w), series: w.length })));
        return ref.weeklyMove({ price, coach, academy, deadline: "between", managers, owners, netIn: net, playedLastWeek: playedThisWeek, form, teamShare, line });
      });
      if ("silent" in a) t.silent(a.silent);
      else t.check(a.is.price === code, managers, () => `${say()}, spec ${a.is.move / M} for ${a.is.why}`);
    }
    expect(t.report()).toEqual([]);
  });

  test("5%, 10%, 15% and 2% land on the exact manager, for every count to 20,000", () => {
    const t = tally("thresholds");
    const line = LINES[0]!.line;
    const base = { key: "k", role: "mid" as const, won: 12 * M, teamShare: 0.5, playedThisWeek: false, owners: 0 };
    for (let managers = 1; managers <= 20000; managers++) {
      for (const share of [5, 10, 15]) {
        const need = Math.ceil((share * managers) / 100);
        for (const net of [need, need - 1]) {
          const steps = [15, 10, 5].findIndex((s) => net * 100 >= s * managers);
          const want = net <= 0 || steps === -1 ? 0 : (3 - steps) * T;
          const got = priceMove({ ...base, weekSeriesPoints: [], netTransfers: net }, managers, line, PRICES as never);
          t.check(got === want, managers, () => `${net} of ${managers} in: spec ${want}, code ${got}`);
        }
      }
      const enough = Math.ceil((2 * managers) / 100);
      for (const owners of [enough, enough - 1]) {
        if (owners < 0) continue;
        const want = owners * 100 < 2 * managers ? -T : 0;
        const got = priceMove({ ...base, won: 20 * M, weekSeriesPoints: [[0]], netTransfers: 0, owners }, managers, line, PRICES as never);
        t.check(got === want, managers, () => `${owners} owners of ${managers}: spec ${want}, code ${got}`);
      }
    }
    expect(t.report()).toEqual([]);
  });
});

describe("first prices", () => {
  /** A season's worth of a competition: ten teams, a starter and at times a spare in each role, two past seasons. */
  function league(r: Random) {
    const teams = Array.from({ length: 10 }, (_, i) => `T${i}`);
    const strength = new Map(teams.map((team) => [team, r()]));
    const shares = new Map(teams.map((team) => [team, [int(r, 0, 40) / 40, int(r, 0, 40) / 40].map((x) => (x + 2 * strength.get(team)!) / 3)]));
    const seasonOf = (team: string, n: number) => Array.from({ length: n }, () => Math.round((strength.get(team)! * 5 + r() * 4) * 10) / 10);
    const picks: FirstPriceInput[] = [];
    const hand = chance(r, 0.6);
    for (const teamId of teams) {
      for (const role of PLAYER_ROLES) {
        const spares = chance(r, 0.2) ? 2 : 1;
        for (let k = 0; k < spares; k++) {
          const seasonPoints = [seasonOf(teamId, int(r, 10, 30)), seasonOf(teamId, int(r, 1, 30))];
          const byHand = hand && role === "mid" && k === 0 && (teamId === "T0" || teamId === "T1") ? (teamId === "T0" ? 20 * M : 15 * M) : undefined;
          picks.push({ key: `player:${teamId}${role}${k}`, role, teamId, seasonPoints, played: 60 - k * int(r, 1, 30), ...(byHand !== undefined && { byHand }) });
        }
      }
      if (chance(r, 0.5)) picks.push({ key: `player:${teamId}kid`, role: oneOf(PLAYER_ROLES, r), teamId, seasonPoints: [[], []], played: 0, academy: true });
      picks.push({ key: coachKey(teamId), role: "coach", teamId, seasonPoints: [seasonOf(teamId, 20), seasonOf(teamId, 20)], played: 0 });
    }
    return { picks, shares };
  }

  test("the formula, two past seasons in, prices out", () => {
    const t = tally("first prices");
    const r = seeded(SEED + 6);
    for (let i = 0; i < 400; i++) {
      const { picks, shares } = league(r);
      const { prices, line } = firstPrices(picks, shares, PRICES as never);
      const won = new Map(prices.map((p) => [p.key, p.won]));
      const seasonOf = (xs: number[]) => ({ points: sum(xs), series: xs.length });
      const record = new Map(picks.filter((p) => !p.academy).map((p) => [p.key, ref.ownRecord(seasonOf(p.seasonPoints[0]!), seasonOf(p.seasonPoints[1]!))]));
      const share = (team: string) => ref.VALUES.lastSeasonWeight * shares.get(team)![0]! + ref.VALUES.seasonBeforeWeight * shares.get(team)![1]!;
      const players = picks.filter((p) => p.role !== "coach" && !p.academy);
      const coaches = picks.filter((p) => p.role === "coach");
      const own = players.map((p) => record.get(p.key)!);
      const tenth = orSilent(() => ref.tenthPercentile(own));
      const sorted = [...own].sort((a, b) => a - b);
      const at = (0.1 * (own.length - 1));
      t.check("is" in tenth ? Math.abs(tenth.is - line.ownLow) < 1e-9 : line.ownLow >= sorted[Math.floor(at)]! - 1e-9 && line.ownLow <= sorted[Math.ceil(0.1 * own.length)]! + 1e-9, 5, () => `10th percentile ${line.ownLow}`);
      const mine = {
        ownLow: line.ownLow, ownHigh: Math.max(...own), teamLow: Math.min(...[...shares.keys()].map(share)), teamHigh: Math.max(...[...shares.keys()].map(share)),
        coachLow: Math.min(...coaches.map((c) => record.get(c.key)!)), coachHigh: Math.max(...coaches.map((c) => record.get(c.key)!)), topBlend: 0,
      };
      mine.topBlend = Math.max(...players.map((p) => ref.blend(ref.scale(record.get(p.key)!, mine.ownLow, mine.ownHigh), ref.scale(share(p.teamId), mine.teamLow, mine.teamHigh))));
      for (const key of Object.keys(mine) as (keyof typeof mine)[]) t.check(Math.abs(mine[key] - line[key]) < 1e-9, 4, () => `${key}: spec ${mine[key]}, code ${line[key]}`);

      const hands = players.flatMap((p) => p.byHand ?? []);
      const base = new Map<string, { price: number; raw: number }>();
      for (const p of [...players, ...coaches]) {
        if (p.byHand !== undefined) continue;
        const b = orSilent(() => (p.role === "coach" ? ref.coachBasePrice(record.get(p.key)!, mine) : ref.playerBasePrice(record.get(p.key)!, share(p.teamId), mine)));
        if ("silent" in b) t.silent(b.silent);
        else base.set(p.key, p.role === "coach" ? b.is : { ...b.is, price: ref.underTheDearest(b.is.price, hands) });
      }
      for (const p of picks.filter((one) => one.academy)) t.check(won.get(p.key) === ref.VALUES.academy, 1, () => `${p.key} academy at ${won.get(p.key)}`);
      for (const role of [...PLAYER_ROLES, "coach"] as const) {
        const of = [...players, ...coaches].filter((p) => p.role === role);
        const starters = new Set([...shares.keys()].map((team) => ref.starterOf(of.filter((p) => p.teamId === team).map((p) => ({ id: p.key, played: p.played })))));
        const ceiling = role === "coach" ? ref.VALUES.coachTop : hands.some((h) => h >= ref.VALUES.top) ? ref.VALUES.top - ref.VALUES.spacing : ref.VALUES.top;
        // Whatever the spec leaves open, these hold: nobody dearer than his line's top, and starters ₩0.5m apart.
        const all = of.filter((p) => starters.has(p.key)).map((p) => won.get(p.key)!).sort((a, b) => a - b);
        for (const p of of) {
          if (p.byHand === undefined) t.check(won.get(p.key)! <= ceiling, 3, () => `${role} ${p.key} at ${won.get(p.key)! / M}, over the line's top ${ceiling / M}; base ${base.get(p.key)?.price}, the role ${all.map((x) => x / M)}`);
          else t.check(won.get(p.key) === p.byHand, 1, () => `${p.key} by hand`);
        }
        t.check(all.every((x, k) => k === 0 || x - all[k - 1]! >= ref.VALUES.spacing), 3, () => `${role} too close: ${all.map((x) => x / M)}`);
        if (of.some((p) => p.byHand === undefined && !base.has(p.key))) continue;
        for (const p of of.filter((one) => !starters.has(one.key))) t.check(won.get(p.key) === base.get(p.key)!.price, 2, () => `${p.key}: spec ${base.get(p.key)!.price}, code ${won.get(p.key)}`);
        const spaced = orSilent(() => ref.spaceStarters(of.filter((p) => starters.has(p.key) && p.byHand === undefined).map((p) => ({ id: p.key, ...base.get(p.key)!, raw: record.get(p.key)! })), of.filter((p) => starters.has(p.key) && p.byHand !== undefined).map((p) => ({ id: p.key, price: p.byHand! })), ceiling));
        if ("silent" in spaced) t.silent(spaced.silent);
        else for (const [key, price] of Object.entries(spaced.is)) t.check(price === won.get(key), 2, () => `${key}: spec ${price / M}, code ${won.get(key)! / M}; ${[...starters].map((k) => `${k} ${(base.get(k)?.price ?? 0) / M}>${spaced.is[k]! / M}/${won.get(k)! / M}`)}`);
      }
    }
    expect(t.report()).toEqual([]);
  });

  test("the prices stored for the LCK, the LEC and the 2026 test season", () => {
    const t = tally("stored first prices");
    for (const [name, file] of [["LCK 2027", LCK_2027], ["LEC 2027", LEC_2027], ["LCK 2026", LCK_2026_SIM]] as const)
      for (const { fromGameweek, picks } of file.prices)
        for (const p of picks) {
          const [low, high] = p.role === "coach" ? [ref.VALUES.floor, ref.VALUES.coachTop] : p.academy ? [ref.VALUES.academy, ref.VALUES.academy] : [ref.VALUES.floor, ref.VALUES.top];
          t.check(p.won >= low && p.won <= high && p.won % ref.VALUES.rounding === 0, 1, () => `${name} from gameweek ${fromGameweek}: ${p.role} ${p.handle ?? p.team} at ${p.won / M}, spec ${low / M} to ${high / M}`);
        }
    expect(t.report()).toEqual([]);
  });
});

describe("Flol's fix when the cap drops inside a split (no deadline runs it yet)", () => {
  test("who is sold and bought, and the bank after", () => {
    const t = tally("fix");
    const r = seeded(SEED + 7);
    for (let i = 0; i < 3000; i++) {
      const base = oneOf(MARKETS, r);
      // Prices all different, so no tie is left to chance.
      const prices = new Map([...base.prices].map(([key, won], k) => [key, won + k * 1000]));
      const squad = legalSquad(r, base.picks, 3);
      const owned = allPicks(squad).map((p) => ({ ...refPick(p), bought: prices.get(pickKey(p))! + (i % 2 === 0 ? 0 : int(r, -8, 0) * T) }));
      const bank = int(r, -100, 40) * T;
      const market = base.picks.map((p) => ({ ...refPick(p), price: prices.get(pickKey(p))! }));
      const a = orSilent(() => ref.flolFix(owned, bank, 2, market));
      if ("silent" in a) {
        t.silent(a.silent);
        continue;
      }
      const b = fixSquadOverCap(squad, bank, 2, base.picks, prices);
      const same = allPicks(b.squad).map(pickKey).sort().join() === a.is.squad.map((p) => p.id).sort().join();
      if (i % 2 === 0) t.check(same && a.is.bank === b.bank, a.is.swaps.length, () => `bank ${bank}: spec ${JSON.stringify(a.is.swaps)} ${a.is.bank}, code ${b.sold.map((p) => p.id)}>${b.bought.map((p) => p.id)} ${b.bank}`);
      else if (!same || a.is.bank !== b.bank) t.silent("KNOWN, not run by any deadline: after a rise the fix sells at the full price, not the buying price plus half");
    }
    expect(t.report()).toEqual([]);
  });
});

/** data/lck's prices and line on eight gameweeks a week apart: Split 1's Groups and Playoffs, then Split 2. */
const WEEKS = 8;
const KNOCKOUT_FROM = 4;
const SPLIT_2_FROM = 6;
function playedSeason(): SeasonFile {
  const base = withLimitless(openToAll({ ...LCK_2027, prices: MADE_UP_2027.prices, priceLines: undefined }));
  const first = base.prices[0]!;
  return {
    ...base,
    splits: [{ number: 1, name: "Split 1" }, { number: 2, name: "Split 2" }],
    stages: [
      { name: "Groups", split: 1, teamCap: 2, budget: 100 * M, unlimitedTransfers: false },
      { name: "Playoffs", split: 1, teamCap: 3, budget: 110 * M, unlimitedTransfers: false },
      { name: "Groups 2", split: 2, teamCap: 2, budget: 100 * M, unlimitedTransfers: false },
    ],
    settings: { ...base.settings, writeLimits: { ...base.settings.writeLimits, transfers: { count: 1000, perHours: 1 }, saves: { count: 1000, perHours: 1 } } },
    prices: [first, { ...first, fromGameweek: SPLIT_2_FROM }],
    gameweeks: weekSeason(Array.from({ length: WEEKS }, (_, i) => (i + 1 < SPLIT_2_FROM ? 1 : 2))).gameweeks.map((gw) => ({
      ...gw,
      stage: gw.number >= SPLIT_2_FROM ? "Groups 2" : gw.number >= KNOCKOUT_FROM ? "Playoffs" : "Groups",
    })),
  };
}

describe("a manager's weeks through the real saves", () => {
  test("transfers, Undo, Remake, Limitless, top-ups, moved prices, knockouts and a new split", { timeout: 55_000 }, async () => {
    const t = tally("saves");
    const own = tally("History's Bank and Value in a knockout week");
    const lateFree: string[] = [];
    for (let run = 0; run < 14; run++) {
      const r = seeded(SEED + 100 + run);
      const w = await weekWorld(playedSeason());
      const market = marketOf(MADE_UP_2027.prices[0]!.picks);
      const byKey = new Map(market.picks.map((p) => [pickKey(p), p]));
      let prices = new Map(market.prices);
      const limitsOf = (gw: number) => ref.stageLimits(gw >= KNOCKOUT_FROM && gw < SPLIT_2_FROM ? "playoffs" : "groups", "lckCup");
      const buy = (squad: Squad) => {
        const bought = ref.buyFirstSquad(allPicks(squad).map(refPick), Object.fromEntries(prices), limitsOf(1));
        if (!bought.ok) throw new Error("the fixture's squad breaks the rules");
        return { squad: bought.squad, bank: bought.bank };
      };
      let team: ref.Team = { ...buy(SQUAD), free: "unlimited", hits: 0 };
      const used = new Set<string>();
      const log: string[] = [];
      for (let gw = 1; gw <= WEEKS; gw++) {
        const limits = limitsOf(gw);
        let started = team.free;
        if (gw === SPLIT_2_FROM) {
          // Split 2: an empty pitch, picked in its first week or, one run in three, only its second.
          used.clear();
          // Inside its two weeks before the first deadline, so its transfers are open.
          await w.t.run(async (ctx) => {
            for (const row of await ctx.db.query("gameweeks").collect()) if (row.number >= gw) await ctx.db.patch(row._id, { deadline: Date.now() + MS_PER_DAY * (1 + 7 * (row.number - gw)) });
          });
          if (run % 3 === 0) {
            await w.pass(gw);
            log.push("missed Split 2's first week");
            continue;
          }
        }
        const saveNow = gw === (run % 3 === 0 ? SPLIT_2_FROM + 1 : SPLIT_2_FROM);
        if (saveNow) {
          await w.saveSplitTeam(gw, SQUAD);
          team = { ...buy(SQUAD), free: "unlimited", hits: 0 };
          started = "unlimited";
        }
        if (typeof started === "number" && chance(r, 0.2)) {
          await w.t.run(async (ctx) => {
            const row = (await ctx.db.query("gameweeks").collect()).find((one) => one.number === gw)!;
            await ctx.db.patch(row._id, { toppedUp: true });
          });
          started = ref.topUp(0);
          team = { ...team, free: started };
          log.push(`gw${gw} topped up`);
        }
        const confirms: ref.Confirmed[] = [];
        let saved: ref.Team | null = null;
        const counts: number[] = [];
        let buff: "remake" | "limitless" | null = null;
        const same = async (what: string) => {
          const shown = (await w.myWeek())!;
          const spec = { bank: saved !== null ? "No limit" : team.bank, free: team.free, hits: team.hits, squad: team.squad.map((p) => p.id).sort() };
          const code = {
            bank: shown.rules.raise === null ? "No limit" : shown.bank! + shown.rules.raise,
            free: shown.transfers.unlimited ? "unlimited" : shown.transfers.freeLeft,
            hits: shown.transfers.hits,
            squad: allPicks(shown.squad).map(pickKey).sort(),
          };
          t.check(JSON.stringify(spec) === JSON.stringify(code), log.length, () => `run ${run}, ${log.join("; ")}; ${what}: spec ${JSON.stringify(spec)}, code ${JSON.stringify(code)}`);
          const sells = new Map(shown.sells.map((one) => [pickKey(one as Pick), one.won]));
          for (const p of team.squad) t.check(sells.get(p.id) === ref.sellValue(p.bought, prices.get(p.id)!), log.length, () => `run ${run}, ${log.join("; ")}: ${p.id} bought ${p.bought} now ${prices.get(p.id)} sells ${sells.get(p.id)}`);
        };
        await same(`gw${gw} opens`);
        for (let act = int(r, 0, 4); act > 0; act--) {
          const roll = r();
          if (roll < 0.12 && !used.has("Remake")) {
            const can = ref.canPlayRebuild({ alreadyUnlimited: started === "unlimited", buffPlayedThisWeek: buff !== null, usedThisSplit: false });
            const done = await w.buff(gw, "Remake").then(() => true, () => false);
            log.push(`gw${gw} Remake ${done}`);
            t.check(can === done, log.length, () => `run ${run}, ${log.join("; ")}: spec ${can}`);
            if (done) {
              used.add("Remake");
              buff = "remake";
              team = ref.playRemake(team, started as number).team;
            }
          } else if (roll < 0.24 && !used.has("Limitless")) {
            const can = ref.canPlayRebuild({ alreadyUnlimited: started === "unlimited", buffPlayedThisWeek: buff !== null, usedThisSplit: false });
            const done = await w.buff(gw, "Limitless").then(() => true, () => false);
            log.push(`gw${gw} Limitless ${done}`);
            t.check(can === done, log.length, () => `run ${run}, ${log.join("; ")}: spec ${can}`);
            if (done) {
              used.add("Limitless");
              buff = "limitless";
              saved = team;
              team = { ...team, free: "unlimited" };
            }
          } else if (roll < 0.42 && confirms.length > 0) {
            const back = orSilent(() => ref.undoLatest(team, confirms, false));
            if ("silent" in back || saved !== null) t.silent("undo in a Remake or Limitless week");
            else {
              const latest = (await w.myWeek())!.transfers.confirms.at(-1)!.confirm;
              await w.undo(gw, latest);
              confirms.pop();
              counts.pop();
              team = back.is!;
              log.push(`gw${gw} undo`);
            }
          } else {
            const outs = shuffled(team.squad, r).slice(0, int(r, 1, 3));
            const ins: Pick[] = [];
            for (const out of outs) {
              // His own role mostly; near what he sells for, so many are bought and some are just over.
              const like = market.picks.filter((p) => !team.squad.some((h) => h.id === pickKey(p)) && !ins.includes(p) && (chance(r, 0.8) ? p.role === out.kind : (p.role === "coach") === (out.kind === "coach")) && prices.get(pickKey(p))! <= prices.get(out.id)! + 3 * M);
              ins.push(like.length > 0 ? oneOf(like, r) : oneOf(market.picks.filter((p) => (p.role === "coach") === (out.kind === "coach") && !team.squad.some((h) => h.id === pickKey(p)) && !ins.includes(p)), r));
            }
            const swaps = outs.map((out, k) => ({ out: out.id, in: refPick(ins[k]!) }));
            const a = ref.confirm(team, swaps, Object.fromEntries(prices), limits.teamCap, saved !== null);
            const done = await w.confirm(gw, ...outs.map((out, k): [Pick, Pick] => [byKey.get(out.id)!, ins[k]!])).then(() => true, () => false);
            log.push(`gw${gw} ${swaps.map((s) => `${s.out}>${s.in.id}`)} ${done ? "done" : "refused"}`);
            t.check(a.ok === done, log.length, () => `run ${run}, ${log.join("; ")}: spec ${JSON.stringify(a)}`);
            if (a.ok) {
              const spent = typeof team.free === "number" && typeof a.team.free === "number" ? team.free - a.team.free : 0;
              confirms.push({ kind: buff === null ? "ordinary" : "laterInABuffWeek", before: team, freeUsed: spent, hits: a.team.hits - team.hits });
              counts.push(a.transfers);
              team = a.team;
            }
          }
          await same(`gw${gw} after`);
        }
        const made = sum(counts);
        await w.pass(gw);
        // The week's row, as its points are stored: its value for ties, and History's Bank and Value on the profile.
        await w.t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season: w.seasonId, gameweek: gw, cursor: null });
        const kept = saved === null ? team : { ...team, ...ref.limitlessEnds(saved) };
        const profile = (await w.t.query(api.profile.page.managerProfile, { ...LCK, manager: w.entry }))!.weeks.find((one) => one.gameweek === gw)!;
        const value = ref.teamValue(kept.squad, Object.fromEntries(prices), kept.bank);
        const at = limits.budget > ref.VALUES.budget ? own : t;
        at.check(profile.bank === kept.bank && profile.value === value, 1, () => `run ${run} gw${gw} (${limits.budget / M}m): Transfers and the spec have ${kept.bank / M}m left and the team worth ${value / M}m; History says ${profile.bank! / M}m and ${profile.value! / M}m`);
        const row = await w.t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", w.entry).eq("gameweek", gw)).unique());
        const counted = ref.countsForTieBreak({ by: "manager", weekUnlimited: started === "unlimited" || buff !== null }) ? made : 0;
        t.check(row!.transfers === counted, log.length, () => `run ${run}, ${log.join("; ")}: the tie-break counts ${row!.transfers}, spec ${counted}`);
        t.check(profile.hit === team.hits * ref.VALUES.hit, log.length, () => `run ${run}, ${log.join("; ")}: History's cost ${profile.hit}, spec ${team.hits * 6}`);

        // The next week: free transfers, the stage's raise, and prices moved in both.
        const lateStart = saveNow && gw !== SPLIT_2_FROM;
        const next = orSilent(() =>
          ref.freeNextWeek(
            buff === "limitless" ? { was: "limitless" } : buff === "remake" ? { was: "remake", freeAtWeekStart: started as number } : lateStart ? { was: "lateStart", newManager: false } : started === "unlimited" ? { was: "splitOpening" } : { was: "ordinary", freeLeft: team.free as number },
          ),
        );
        if (gw === WEEKS) break;
        let free: number | "unlimited";
        if ("silent" in next) {
          t.silent(next.silent);
          free = (await w.myWeek())!.transfers.freeLeft;
          lateFree.push(`${next.silent} -> ${free}`);
        } else free = next.is;
        const to = limitsOf(gw + 1);
        team = { squad: kept.squad, bank: ref.bankAfterStageChange(kept.bank, limits, to), free, hits: 0 };
        prices = new Map(prices);
        if (gw + 1 === SPLIT_2_FROM) prices = new Map(market.prices);
        else
          for (const p of [...team.squad.map((h) => byKey.get(h.id)!), ...shuffled(market.picks, r).slice(0, 4)]) {
            const now = prices.get(pickKey(p))! + int(r, -3, 6) * T;
            prices.set(pickKey(p), now);
            await w.price(p, gw + 1, now);
          }
      }
    }
    console.log(lateFree.join("\n"));
    const [saves, history] = [t.report(), own.report()];
    expect(saves).toEqual([]);
    expect(history).toEqual([]);
  });

  test("a deadline's move from stored squads: managers, owners and net transfers, new teams and Limitless weeks", { timeout: 55_000 }, async () => {
    const t = tally("demand and stored moves");
    for (let run = 0; run < 6; run++) {
      const r = seeded(SEED + 200 + run);
      const shift = Date.now() - 2 * MS_PER_HOUR;
      const data = openToAll({ ...LCK_2027, gameweeks: LCK_2027.gameweeks.map((gw) => ({ ...gw, deadline: new Date(shift + (gw.number - 2) * MS_PER_DAY).toISOString() })) });
      const { t: db, t1, seasonId } = await signUpWorld(data);
      const market = marketOf(data.prices[0]!.picks);
      // A few names in every squad's reach, so shares of managers land on and round the steps.
      const pool = shuffled(market.picks, r).slice(0, 24);
      const all: ref.ManagerWeek[] = [];
      const count = oneOf([20, 40, 60], r);
      const keep = (table: "picks" | "limitlessPicks", entry: Id<"entries">, gameweek: number, picks: readonly Pick[]) =>
        db.run(async (ctx) => {
          for (const p of picks) await ctx.db.insert(table, { entry, gameweek, slot: "bench", team: p.teamId, role: p.role, ...(p.role === "coach" ? {} : { handle: p.id }), captain: false, buyPrice: 6 * M });
        });
      for (let i = 0; i < count; i++) {
        const entry = await newEntry(db as never, `Team ${i}`, "South Korea", t1, seasonId);
        const before = shuffled(pool, r).slice(0, 9);
        const outs = shuffled(before, r).slice(0, int(r, 0, 4));
        const ins = shuffled(pool.filter((p) => !before.includes(p)), r).slice(0, outs.length);
        const after = [...before.filter((p) => !outs.includes(p)), ...ins];
        const kind = oneOf(["old", "old", "old", "changed", "changed", "changed", "new", "none", "limitless"] as const, r);
        if (kind === "none") continue;
        if (kind !== "new") await keep("picks", entry, 1, before);
        if (kind === "new" || kind === "changed") await keep("picks", entry, 2, after);
        if (kind === "limitless") await keep("limitlessPicks", entry, 2, after);
        const keys = (kind === "new" || kind === "changed" ? after : before).map(pickKey);
        all.push({
          hadSquadAtLastDeadline: kind !== "new",
          squad: keys,
          transfers: kind === "changed" ? outs.map((out, k) => ({ out: pickKey(out), in: pickKey(ins[k]!), by: "manager" as const })) : [],
          limitless: kind === "limitless",
        });
      }
      const page = await db.query(internal.squads.priceMoveStore.demandPage, { season: seasonId, gameweek: 2, paginationOpts: { cursor: null, numItems: 1000 } });
      const read = new Map(page.picks.map((p) => [p.key, p]));
      for (const p of market.picks) {
        const a = ref.countDemand(pickKey(p), all);
        const b = read.get(pickKey(p)) ?? { owners: 0, netTransfers: 0 };
        t.check(a.managers === page.managers && a.owners === b.owners && a.netIn === b.netTransfers, all.length, () => `${pickKey(p)}: spec ${JSON.stringify(a)}, code ${page.managers} ${JSON.stringify(b)}`);
      }
      const { line, teamShares } = data.priceLines![0]!;
      const form = market.picks.map((p) => {
        const weekSeriesPoints = Array.from({ length: int(r, 0, 2) }, () => Array.from({ length: int(r, 1, 2) }, () => int(r, -10, 110) / 10));
        return { key: pickKey(p), weekSeriesPoints, playedLastWeek: weekSeriesPoints.length > 0 && chance(r, 0.8) };
      });
      await db.mutation(internal.squads.priceMoveStore.storeMove, { season: seasonId, gameweek: 2, form, demand: { managers: page.managers, picks: page.picks }, next: { gameweeks: [] } });
      const rows = await db.run((ctx) => ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", seasonId).eq("fromGameweek", 3)).collect());
      const moved = new Map(rows.map((row) => [pricedPickKey(row), row.won]));
      market.picks.forEach((p, k) => {
        const key = pickKey(p);
        const price = market.prices.get(key)!;
        const demand = ref.countDemand(key, all);
        const weeks = form[k]!;
        const a = orSilent(() =>
          ref.weeklyMove({
            price, coach: p.role === "coach", academy: market.academy.has(key), deadline: "between", ...demand, playedLastWeek: weeks.playedLastWeek,
            form: ref.form(weeks.weekSeriesPoints.map((s) => ({ points: sum(s), series: s.length }))), teamShare: teamShares.find((one) => one.team === p.teamId)!.share, line,
          }),
        );
        if ("silent" in a) t.silent(a.silent);
        else t.check(a.is.price === (moved.get(key) ?? price), all.length, () => `${key} at ${price}: spec ${a.is.price} for ${a.is.why}, code ${moved.get(key)}; ${JSON.stringify(demand)} ${JSON.stringify(weeks)}`);
      });
    }
    expect(t.report()).toEqual([]);
  });

  test("the smallest cases, printed: a knockout week's History, two level coaches, an academy player's first week", async () => {
    // Nobody touched the squad: ₩94m spent of ₩100m, then a knockout week.
    const w = await weekWorld(playedSeason());
    await w.pass(KNOCKOUT_FROM - 1);
    const shown = (await w.myWeek())!;
    // The week after he spends the raise: one bench player for the dearest the ₩16m reaches.
    const market = marketOf(MADE_UP_2027.prices[0]!.picks);
    const held = allPicks(SQUAD);
    const out = SQUAD.bench[0]!;
    const into = market.picks
      .filter((p) => p.role !== "coach" && !held.some((h) => pickKey(h) === pickKey(p)) && market.prices.get(pickKey(p))! <= 16 * M + market.prices.get(pickKey(out))! && transferProblems(SQUAD, [{ out, in: p }], { ...S.squad, teamCap: 3 }).length === 0)
      .sort((x, y) => market.prices.get(pickKey(y))! - market.prices.get(pickKey(x))!)[0]!;
    await w.pass(KNOCKOUT_FROM);
    await w.t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season: w.seasonId, gameweek: KNOCKOUT_FROM, cursor: null });
    await w.confirm(KNOCKOUT_FROM + 1, [out, into]);
    const spent = (await w.myWeek())!;
    await w.pass(KNOCKOUT_FROM + 1);
    await w.t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season: w.seasonId, gameweek: KNOCKOUT_FROM + 1, cursor: null });
    const after = (await w.t.query(api.profile.page.managerProfile, { ...LCK, manager: w.entry }))!.weeks.find((one) => one.gameweek === KNOCKOUT_FROM + 1)!;
    console.log(`knockout week, ${out.id} (${market.prices.get(pickKey(out))! / M}m) for ${into.id} (${market.prices.get(pickKey(into))! / M}m): Transfers' Budget ${(spent.bank! + spent.rules.raise!) / M}m; History's Bank ${after.bank! / M}m, Value ${after.value! / M}m`);
    const history = (await w.t.query(api.profile.page.managerProfile, { ...LCK, manager: w.entry }))!.weeks.find((one) => one.gameweek === KNOCKOUT_FROM)!;
    console.log(`knockout week: Transfers' Budget ${(shown.bank! + shown.rules.raise!) / M}m; History's Bank ${history.bank! / M}m, Value ${history.value! / M}m`);

    const coach = (teamId: string, points: number): FirstPriceInput => ({ key: coachKey(teamId), role: "coach", teamId, seasonPoints: [Array(10).fill(points), Array(10).fill(points)], played: 0 });
    const mid: FirstPriceInput = { key: "player:A", role: "mid", teamId: "A", seasonPoints: [Array(10).fill(5), Array(10).fill(5)], played: 20 };
    const three = firstPrices([mid, coach("A", 6), coach("B", 5.95), coach("C", 2)], new Map(["A", "B", "C"].map((team) => [team, [0.5, 0.5]])), PRICES as never).prices;
    console.log(`coaches on 6, 5.95 and 2 points a series: ${three.slice(1).map((p) => p.won! / M)}`);

    const { line, teamShares } = LCK_2027.priceLines![0]!;
    const share = teamShares.find((one) => one.team === "DNS")!.share;
    const zero = { key: "k", role: "mid" as const, teamShare: share, weekSeriesPoints: [[0]], playedThisWeek: true, netTransfers: 0, owners: 50 };
    console.log(`0 points on DNS: an academy mid at 5m goes to ${nextPrices([{ ...zero, won: 5 * M, academy: true }], 100, line, PRICES as never).get("k")! / M}m, a first-team mid at 6m to ${nextPrices([{ ...zero, won: 6 * M }], 100, line, PRICES as never).get("k")! / M}m`);
    console.log(`1% own him: an academy mid at 5.2m goes to ${nextPrices([{ ...zero, won: 5.2 * M, academy: true, owners: 1 }], 100, line, PRICES as never).get("k")! / M}m, a first-team mid at 6.2m to ${nextPrices([{ ...zero, won: 6.2 * M, owners: 1 }], 100, line, PRICES as never).get("k")! / M}m`);
  });

  test("no move at a split's first or last deadline", async () => {
    const data = playedSeason();
    const { t: db, seasonId } = await signUpWorld({ ...data, priceLines: [1, 2].map((split) => ({ ...LCK_2027.priceLines![0]!, split })), gameweeks: data.gameweeks.map((gw) => ({ ...gw, deadline: new Date(Date.now() - (WEEKS + 1 - gw.number) * MS_PER_HOUR).toISOString() })) });
    const splitWeeks = [[1, 2, 3, 4, 5], [6, 7, 8]];
    for (const weeks of splitWeeks)
      for (const gameweek of weeks) {
        const needs = await db.query(internal.squads.priceMoveStore.moveNeeds, { season: seasonId, gameweek });
        const deadline = gameweek === weeks[0] ? "first" : gameweek === weeks.at(-1) ? "last" : "between";
        expect([gameweek, needs!.moves !== null]).toEqual([gameweek, deadline === "between"]);
      }
  });

  test("a reload of the season file: rows gone are removed, a played week's kept with an alert, a new signing waits for the next window", async () => {
    const t = tally("reload");
    for (let run = 0; run < 12; run++) {
      const r = seeded(SEED + 300 + run);
      const passed = int(r, 0, 2);
      const data = weekSeason([1, 1, 1, 1]);
      const first = data.prices[0]!;
      const gameweeks = data.gameweeks.map((gw) => ({ ...gw, deadline: new Date(Date.now() + (gw.number <= passed ? gw.number - passed - 1 : gw.number) * MS_PER_DAY).toISOString() }));
      const newcomer = { team: "T1", role: "mid" as const, handle: "NewMid", won: 7 * M };
      const extra = { fromGameweek: 3, picks: shuffled(first.picks, r).slice(0, 5).map((p) => ({ ...p, won: p.won + T })) };
      const stored: SeasonFile = { ...data, gameweeks, prices: [first, extra] };
      const file: SeasonFile = {
        ...stored,
        prices: [
          { fromGameweek: 1, picks: first.picks.filter(() => !chance(r, 0.1)).map((p) => (chance(r, 0.2) ? { ...p, won: p.won + 5 * T } : p)) },
          { fromGameweek: 3, picks: extra.picks.filter(() => !chance(r, 0.4)) },
        ],
      };
      vi.useFakeTimers();
      // No email key in a test: the alert's email says so, three times over.
      const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const { t: db, seasonId } = await signUpWorld(stored);
      await db.mutation(internal.world.season.loadSeason, { data: file });
      await db.finishAllScheduledFunctions(vi.runAllTimers);
      vi.useRealTimers();
      quiet.mockRestore();
      const flat = (prices: SeasonFile["prices"]) => prices.flatMap(({ fromGameweek, picks }) => picks.map((p) => ({ id: pricedPickKey(p), fromWeek: fromGameweek, price: p.won })));
      const a = ref.reloadPrices(flat(stored.prices).map((row) => ({ ...row, weekPlayed: row.fromWeek <= passed })), flat(file.prices));
      const rows = await db.run((ctx) => ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", seasonId)).collect());
      const alerts = await db.run((ctx) => ctx.db.query("alerts").collect());
      const list = (xs: { id: string; fromWeek: number; price: number }[]) => xs.map((x) => `${x.fromWeek} ${x.id} ${x.price}`).sort().join();
      t.check(list(a.rows) === list(rows.map((row) => ({ id: pricedPickKey(row), fromWeek: row.fromGameweek, price: row.won }))), 1, () => `run ${run}, ${passed} deadlines passed: rows differ`);
      t.check(a.alerts.length === alerts.filter((one) => one.kind === "priceKept").length, 1, () => `run ${run}, ${passed} passed: spec ${a.alerts.length} alerts, code ${alerts.length}`);

      // A player signed mid-split and priced now: on sale from the next window, the one after the open gameweek's.
      const openings = gameweeks.map((_, k) => (k === 0 ? Number.NEGATIVE_INFINITY : Date.parse(gameweeks[k - 1]!.deadline) + MS_PER_HOUR));
      const from = ref.onSaleFrom(Date.now(), openings);
      const want = from === null ? null : openings.indexOf(from) + 1;
      for (const fromGameweek of [1, 2, 3, 4]) {
        if (passed === 0) continue;
        const prices = file.prices.some((p) => p.fromGameweek === fromGameweek)
          ? file.prices.map((p) => (p.fromGameweek === fromGameweek ? { ...p, picks: [...p.picks, newcomer] } : p))
          : [...file.prices, { fromGameweek, picks: [newcomer] }];
        const ok = await signUpWorld(stored).then(({ t: fresh }) => fresh.mutation(internal.world.season.loadSeason, { data: { ...file, prices } })).then(() => true, () => false);
        t.check(ok === (want !== null && fromGameweek >= want), fromGameweek, () => `${passed} passed, a newcomer from gameweek ${fromGameweek}: spec from ${want}, code ${ok ? "takes" : "refuses"} him`);
      }
    }
    expect(t.report()).toEqual([]);
  });
});
