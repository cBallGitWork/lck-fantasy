// From a saved nine to a team's total, held to a second version written from the spec alone (spec/01, 03, 04,
// 05, 06, 10, 12): random squads, swaps, transfers, buffs and weeks through both, on the pages' own code, the
// tables' own code, and the weekly saves on a database.
import { describe, expect, test, vi } from "vitest";
import * as ref from "/private/tmp/claude-501/s/430005243856/scratchpad/r4/ref/flol-nine-and-captain";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { oneOf, seeded } from "../../shared/seeded";
import { sum } from "../../shared/sum";
import { MS_PER_DAY } from "../../shared/time";
import { RIFT_SLOT_OF, type SquadSlot } from "../../src/rift";
import { pickReducer, type PickState, type PickTeam } from "../../src/screens/pick-team/model";
import { arrange as arrangeOnPage } from "../../src/screens/transfers/lineup";
import { add, EMPTY_PLAN, moves, remove, type ListPlayer, type SquadPlayer, type TransferRules } from "../../src/screens/transfers/plan";
import type { ShownPick, ShownSeries, ShownWeek } from "../../src/server/liveWeek";
import { scoredWeek, subbed, type MyWeek } from "../../src/server/myPoints";
import { sentTeam, teamOf } from "../../src/screens/pick-team/server";
import { internal } from "../_generated/api";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { world as pointsWorld } from "../gameweeks/pointsStore.fixture";
import { entryWeek, storedWeekSeries } from "../gameweeks/pointsStore";
import { seriesYou } from "../gameweeks/seriesLine";
import { pickWeekPoints, scoreLineup, scoringRulesOf, type ManagerWeek, type ScoringRules } from "../gameweeks/weekPoints";
import { firstCaptain } from "../signIn/signUp";
import { SQUAD } from "../signIn/store.setup";
import { autoSubs } from "../squads/autoSubs";
import { priciestStarter } from "../squads/budget";
import type { PlayedBuff } from "../squads/buffs";
import { armbandProblems, type Armband } from "../squads/carry";
import { allPicks, coachKey, pickKey, playerKey, squadProblems, type Pick, type PlayerRole, type Squad, type SquadSettings } from "../squads/squad";
import { arrangeByRole, transferProblems } from "../squads/squadAfterTransfers";
import { passArmband } from "../squads/storedWeek";
import { season, world as weekWorld } from "../squads/weekStore.setup";
import { settledGameweeksOf } from "../world/gameweekSettings";
import { LCK_2027 } from "../world/season";
import { MADE_UP_2027, withLimitless } from "../world/season.fixture";

const SEED = 20261229;
type Random = () => number;
const int = (r: Random, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const chance = (r: Random, p: number) => r() < p;
function shuffled<T>(list: readonly T[], r: Random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = int(r, 0, i);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const RULES: ScoringRules = scoringRulesOf(LCK_2027.settings as never);
const SETTINGS: SquadSettings = LCK_2027.settings.squad;
const NO_CAP: SquadSettings = { ...SETTINGS, teamCap: null };

const SILENT = "silent: ";
const REFUSED = "refused: ";
/** The reference's answer, or its word for a case the spec doesn't settle, or forbids. */
function answer<T>(run: () => T): { value: T } | { silent: string } | { refused: string } {
  try {
    return { value: run() };
  } catch (e) {
    if (e instanceof Error && e.message.startsWith(SILENT)) return { silent: e.message.slice(SILENT.length) };
    if (e instanceof Error && e.message.startsWith(REFUSED)) return { refused: e.message.slice(REFUSED.length) };
    throw e;
  }
}

/** Every difference found, the smallest of each kind printed by the assertion. */
function differences() {
  const found: { size: number; what: string }[] = [];
  return {
    check(size: number, what: string, code: unknown, spec: unknown, detail: () => unknown) {
      const [a, b] = [JSON.stringify(code), JSON.stringify(spec)];
      if (a !== b) found.push({ size, what: `${what}: code ${a}, spec ${b}, on ${JSON.stringify(detail())}` });
    },
    smallest: () => found.sort((a, b) => a.size - b.size || a.what.length - b.what.length).slice(0, 4).map((one) => one.what),
    count: () => found.length,
  };
}
const none = (d: ReturnType<typeof differences>) => expect({ count: d.count(), smallest: d.smallest() }).toEqual({ count: 0, smallest: [] });

// ---------------------------------------------------------------- shapes, both ways

const STARTERS = ref.SIX;
const pickOf = ({ id, role, team }: ref.Player): Pick => ({ id, teamId: team, role });
const coachOf = ({ team }: ref.Coach): Pick => ({ id: team, teamId: team, role: "coach" });
const squadOf = (nine: ref.Nine): Squad => ({
  starters: [...STARTERS.map((slot) => ({ slot, pick: pickOf(nine[slot]) })), { slot: "coach" as const, pick: coachOf(nine.coach) }],
  bench: [pickOf(nine.bench1), pickOf(nine.bench2)],
});
const armbandOf = ({ captain, second }: ref.Armbands): Armband => (second === null ? { captain } : { captain, secondCaptain: second });
const armsOf = ({ captain, secondCaptain }: Armband): ref.Armbands => ({ captain, second: secondCaptain ?? null });
/** Who sits where, by id, however either version holds it. */
const seatsOfNine = (nine: ref.Nine) => [...ref.SEATS.map((seat) => nine[seat].id), nine.coach.team];
const seatsOfSquad = ({ starters, bench }: Squad) => [...STARTERS.map((slot) => starters.find((one) => one.slot === slot)!.pick.id), ...bench.map((one) => one.id), starters.find((one) => one.slot === "coach")!.pick.id];
const RIFT_OF: Record<ref.Seat, SquadSlot> = { ...RIFT_SLOT_OF, bench1: "bench1", bench2: "bench2" };

// ---------------------------------------------------------------- made-up squads

const TEAMS = ["T1", "GEN", "HLE", "DK", "KT", "NS"];
const PRICES = [5, 5.5, 5.5, 9, 14, 14, 17.5];
const POOL_A_ROLE = 5;
/** Five of each role, on random teams, at prices that often tie. */
const poolOf = (r: Random): ref.Player[] => ref.ROLES.flatMap((role) => Array.from({ length: POOL_A_ROLE }, (_, i) => ({ id: `${role}${i + 1}`, role, team: oneOf(TEAMS, r), price: oneOf(PRICES, r) })));

/** A legal nine from a pool: the role slots by role, the flex and bench of any. */
function nineFrom(pool: readonly ref.Player[], r: Random): ref.Nine {
  const left = shuffled(pool, r);
  const take = (fits: (p: ref.Player) => boolean) => left.splice(left.findIndex(fits), 1)[0]!;
  const roles = Object.fromEntries(ref.ROLES.map((role) => [role, take((p) => p.role === role)])) as Record<ref.Role, ref.Player>;
  // Often two of the spare three share a role, or are the flex's.
  const spareRole = oneOf(ref.ROLES, r);
  const spare = () => take((p) => (chance(r, 0.4) ? p.role === spareRole : true) || left.every((one) => one.role !== spareRole));
  return { ...roles, flex: spare(), bench1: spare(), bench2: spare(), coach: { team: oneOf(TEAMS, r) } };
}
const starterIds = (nine: ref.Nine) => STARTERS.map((slot) => nine[slot].id);
function armsFor(nine: ref.Nine, double: boolean, r: Random): ref.Armbands {
  const [captain, second] = shuffled(starterIds(nine), r);
  return { captain: captain!, second: double ? second! : null };
}

const BUFFS: Record<Exclude<ref.Buff, null>, PlayedBuff> = {
  doubleCaptain: { effect: "doubleCaptain", multiplier: 2 },
  remake: { effect: "freeTransfers" },
  limitless: { effect: "limitless" },
  coachTriple: { effect: "coachMultiplier", multiplier: 3 },
  benchScores: { effect: "benchBoost" },
};
const buffOf = (buff: ref.Buff): PlayedBuff | null => (buff === null ? null : BUFFS[buff]);

describe("a nine's shape", () => {
  const CASES = 4000;
  test(`the same nines are legal, the same armbands and the same teams over the cap (${CASES} random nines, half broken on purpose)`, () => {
    const r = seeded(SEED);
    const d = differences();
    const seen = { legal: 0, broken: 0 };
    for (let i = 0; i < CASES; i++) {
      const pool = poolOf(r);
      const nine = nineFrom(pool, r);
      const buff: ref.Buff = chance(r, 0.3) ? "doubleCaptain" : null;
      let arms = armsFor(nine, buff === "doubleCaptain", r);
      if (chance(r, 0.5)) {
        const kind = int(r, 0, 4);
        if (kind === 0) nine[oneOf(ref.SEATS, r)] = oneOf(pool, r);
        else if (kind === 1) [nine.flex, nine.bench1] = [nine[oneOf(ref.ROLES, r)], nine.flex];
        else if (kind === 2) arms = { ...arms, captain: oneOf([nine.bench1.id, nine.bench2.id, nine.coach.team, "nobody"], r) };
        else if (kind === 3) arms = { ...arms, second: buff === null ? null : oneOf([arms.captain, nine.bench1.id, nine.coach.team], r) };
        else [nine.top, nine.bench2] = [nine.bench2, nine.top];
      }
      const squad = squadOf(nine);
      const code = [...squadProblems(squad, NO_CAP), ...armbandProblems(squad, armbandOf(arms))];
      const spec = ref.nineProblems(nine, arms, buff);
      seen[spec.length === 0 ? "legal" : "broken"]++;
      d.check(spec.length, "legal", code.length === 0, spec.length === 0, () => ({ nine: seatsOfNine(nine), arms, spec, code }));
      for (const cap of [2, 3, null]) {
        const over = squadProblems(squad, { ...SETTINGS, teamCap: cap }).flatMap((one) => (one.rule === "overTeamCap" ? [one.teamId] : [])).sort();
        d.check(over.length, `over a cap of ${cap}`, over, ref.teamsOverCap(nine, cap), () => ({ nine: ref.SEATS.map((seat) => nine[seat]), coach: nine.coach }));
      }
    }
    expect(Math.min(seen.legal, seen.broken)).toBeGreaterThan(CASES / 5);
    none(d);
  });
});

// ---------------------------------------------------------------- a week's points

const POINTS = [-9, -5, -3, -2, -1, 0, 0, 1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 25];

/** The week as Points' page is given it: each scoring pick's points split over one or two series. */
function shownWeekOf(points: ReadonlyMap<string, number>, final: boolean, r: Random): ShownWeek {
  const picks: ShownPick[][] = [[], []];
  for (const [key, all] of points) {
    const first = chance(r, 0.4) ? int(r, -3, 9) : null;
    const pick = (value: number): ShownPick => ({ key, team: "T1", points: value, games: [] });
    if (first !== null) picks[1]!.push(pick(first));
    picks[0]!.push(pick(first === null ? all : all - first));
  }
  const series = picks.map((list, i) => ({ id: `s${i}`, startedAt: i, teams: ["T1", "GEN"], score: [2, 0], state: "final", picks: list }) as unknown as ShownSeries);
  return { final, series, toCome: [] };
}

describe("a week scored", () => {
  const CASES = 20000;
  test(`subs, line-up, total, Captain's points and the Series line, on the tables and on Points (${CASES} random weeks)`, () => {
    const r = seeded(SEED + 1);
    const d = differences();
    const seen = { subs: 0, twoSubs: 0, captainOut: 0, bothOut: 0, nobody: 0, zero: 0 };
    for (let i = 0; i < CASES; i++) {
      const nine = nineFrom(poolOf(r), r);
      const buff = oneOf<ref.Buff>([null, null, null, "doubleCaptain", "doubleCaptain", "remake", "limitless", "coachTriple", "benchScores"], r);
      const arms = armsFor(nine, buff === "doubleCaptain", r);
      const weekFinal = chance(r, 0.8);
      const out = oneOf([0, 0.1, 0.3, 0.5, 0.9, 1], r);
      const players: ref.WeekOfPlayers = {};
      const points = new Map<string, number>();
      for (const seat of ref.SEATS) {
        const { id } = nine[seat];
        if (chance(r, out)) {
          if (chance(r, 0.3)) players[id] = { games: 0, points: 0 };
          continue;
        }
        players[id] = { games: int(r, 1, 6), points: oneOf(POINTS, r) };
        points.set(playerKey(id), players[id].points);
      }
      // The coach's team may have no series; a forfeit gives it −1 or 3 with no game.
      const coachPoints = chance(r, 0.25) ? null : oneOf([-1, 0, 3, 5, 9, 14], r);
      if (coachPoints !== null) points.set(coachKey(nine.coach.team), coachPoints);
      // Somebody else's too, never his.
      points.set(playerKey("someone else"), 20);
      const extraTransfers = oneOf([0, 0, 1, 2, 5], r);

      const spec = ref.teamWeek({ nine, arms, buff, players, coachPoints: coachPoints ?? 0, extraTransfers, weekFinal });
      const hits = buff === "remake" ? 0 : extraTransfers;
      const squad = squadOf(nine);
      const week: ManagerWeek = { manager: "Baron Steal FC", gameweek: 5, squad, armband: armbandOf(arms), buff: buffOf(buff), hits };
      const played = new Set(points.keys());
      const detail = () => ({ nine: ref.SEATS.map((seat) => `${seat} ${nine[seat].id} ${players[nine[seat].id]?.games ?? 0}g ${players[nine[seat].id]?.points ?? 0}`), coachPoints, arms, buff, weekFinal, extraTransfers });
      const size = ref.SEATS.filter((seat) => !ref.played(players, nine[seat].id)).length + (buff === null ? 0 : 1);

      const scored = scoreLineup(week, { weekPoints: points, played }, RULES, weekFinal);
      const page = scoredWeek({ ...week, names: [], split: 1, rules: { captainMultiplier: RULES.captainMultiplier, hitPoints: RULES.hitPoints, bestGames: 2 } } as MyWeek, shownWeekOf(points, weekFinal, r));
      d.check(size, "the tables' total", scored.total, spec.total, detail);
      d.check(size, "the tie-break's Captain points", scored.captainPoints, spec.captainPoints, detail);
      d.check(size, "Points' total", page.total, spec.total, detail);
      if (buff !== "benchScores") {
        const subs = spec.subs.map(({ slot, off, on }) => [slot, off, on]);
        d.check(size, "subs", autoSubs(squad, weekFinal ? played : new Set(allPicks(squad).map(pickKey))).subs.map((one) => [one.slot, one.out.id, one.in.id]), subs, detail);
        const placed = subbed(page);
        const stood = ref.nineAfterSubs(nine, spec.subs);
        d.check(size, "who stands where on Points", [...STARTERS.map((slot) => placed.starters.find((one) => one.slot === slot)!.pick.id), ...placed.bench.map((one) => one.pick.id)], ref.SEATS.map((seat) => stood[seat].id), detail);
        for (const line of spec.lines) {
          const shown = placed.starters.find((one) => one.slot === line.slot)!;
          d.check(size, `Points' ${line.slot}`, [shown.pick.id, shown.points ?? 0, shown.counts], [line.id, line.counts, true], detail);
        }
        if (spec.subs.length > 0) seen.subs++;
        if (spec.subs.length > 1) seen.twoSubs++;
      }
      // The Series line counts who scores, with no multiplier (spec/12, Series page).
      d.check(size, "the Series line", seriesYou({ squad, benchBoost: buff === "benchScores", played }, points, weekFinal), sum(spec.lines.map((line) => line.points)), detail);
      const captainOut = !ref.played(players, arms.captain);
      if (captainOut) seen.captainOut++;
      if (captainOut && arms.second !== null && !ref.played(players, arms.second)) seen.bothOut++;
      if (size >= 8) seen.nobody++;
      if (Object.values(players).some((one) => one!.games > 0 && one!.points === 0)) seen.zero++;
    }
    expect(Math.min(...Object.values(seen)), JSON.stringify(seen)).toBeGreaterThan(200);
    none(d);
  });
});

// ---------------------------------------------------------------- Pick Team's page

describe("Pick Team", () => {
  const CASES = 1500;
  const STEPS = 12;
  const pageTeam = (nine: ref.Nine, arms: ref.Armbands, buff: PickTeam["buff"]): PickTeam => ({
    slots: Object.fromEntries([...ref.SEATS.map((seat) => [RIFT_OF[seat], nine[seat].id]), ["coach", `coach ${nine.coach.team}`]]) as PickTeam["slots"],
    captain: arms.captain,
    ...(arms.second !== null && { secondCaptain: arms.second }),
    ...(buff && { buff }),
  });
  test(`taps, both Captains' keys and Double Captain (${CASES} managers, ${STEPS} presses each)`, () => {
    const r = seeded(SEED + 2);
    const d = differences();
    const seen = { swaps: 0, refusedSwaps: 0, passed: 0, ties: 0, traded: 0 };
    for (let i = 0; i < CASES; i++) {
      let nine = nineFrom(poolOf(r), r);
      let arms = armsFor(nine, false, r);
      const all = [...ref.SEATS.map((seat) => nine[seat])];
      const roleOf = (id: string) => (id.startsWith("coach ") ? ("coach" as const) : RIFT_SLOT_OF[all.find((p) => p.id === id)!.role]);
      const priceOf = (id: string) => all.find((p) => p.id === id)!.price;
      const press = pickReducer(roleOf, priceOf);
      const team = pageTeam(nine, arms, undefined);
      let page: PickState = { saved: team, draft: team, view: "rift" };
      for (let step = 0; step < STEPS; step++) {
        const before = { nine: seatsOfNine(nine), arms };
        const kind = int(r, 0, 5);
        const [a, b] = shuffled([...all.map((p) => p.id), `coach ${nine.coach.team}`], r) as [string, string];
        if (kind <= 2) {
          page = press(press(press(page, { type: "close" }), { type: "select", id: a }), { type: "select", id: b });
          if (ref.canSwap(nine, a, b)) {
            const next = ref.swap(nine, arms, a, b);
            if (next.arms.captain !== arms.captain || next.arms.second !== arms.second) seen.passed++;
            ({ nine, arms } = next);
            seen.swaps++;
          } else seen.refusedSwaps++;
        } else if (kind === 3) {
          page = press(page, { type: "makeCaptain", id: a });
          if (a === arms.second) seen.traded++;
          const made = answer(() => ref.makeCaptain(nine, arms, a));
          if ("value" in made) arms = made.value;
        } else if (kind === 4) {
          page = press(page, { type: "makeSecondCaptain", id: a });
          const made = answer(() => ref.makeSecondCaptain(nine, arms, a));
          if ("value" in made) arms = made.value;
        } else if (arms.second === null) {
          page = press(page, { type: "playBuff", buff: "doubleCaptain" });
          const played = answer(() => ref.playDoubleCaptain(nine, arms));
          const landing = priciestStarter(squadOf(nine), new Map(all.map((p) => [playerKey(p.id), p.price])), arms.captain)!.id;
          // The page and the server land the second C on the same man, a tie included.
          d.check(step, "the page's landing beside the server's", page.draft.secondCaptain, landing, () => before);
          if ("value" in played) arms = played.value;
          else {
            seen.ties++;
            // The spec settles only that he is one of the priciest who isn't Captain.
            const others = STARTERS.map((slot) => nine[slot]).filter((p) => p.id !== arms.captain);
            d.check(step, "a tied landing is one of the priciest", priceOf(landing), Math.max(...others.map((p) => p.price)), () => before);
            arms = { ...arms, second: landing };
          }
        } else {
          page = press(page, { type: "cancelBuff" });
          arms = ref.cancelDoubleCaptain(arms);
        }
        const { slots, captain, secondCaptain } = page.draft;
        d.check(step, "after a press", [...ref.SEATS.map((seat) => slots[RIFT_OF[seat]]), captain, secondCaptain ?? null], [...ref.SEATS.map((seat) => nine[seat].id), arms.captain, arms.second], () => ({ before, kind, a, b }));
      }
    }
    expect(Math.min(...Object.values(seen)), JSON.stringify(seen)).toBeGreaterThan(100);
    none(d);
  });

  test("a new team's Captain is its priciest starter, top to flex on a tie (3000 nines)", () => {
    const r = seeded(SEED + 3);
    const d = differences();
    for (let i = 0; i < 3000; i++) {
      const nine = nineFrom(poolOf(r), r);
      const prices = new Map([...ref.SEATS.map((seat) => [playerKey(nine[seat].id), nine[seat].price] as const), [coachKey(nine.coach.team), 99] as const]);
      d.check(1, "first Captain", firstCaptain(squadOf(nine), prices), ref.firstCaptain(nine), () => ref.SEATS.map((seat) => nine[seat]));
    }
    none(d);
  });
});

// ---------------------------------------------------------------- transfers: who sits where, and who gets the C

interface MadeTransfers {
  nine: ref.Nine;
  transfers: ref.Transfer[];
}
function madeTransfers(r: Random, most: number): MadeTransfers {
  const pool = poolOf(r);
  const nine = nineFrom(pool, r);
  const held = new Set(ref.SEATS.map((seat) => nine[seat].id));
  const fresh = shuffled(pool.filter((p) => !held.has(p.id)), r);
  // Often two buys of one role.
  const role = oneOf(ref.ROLES, r);
  const buys = chance(r, 0.6) ? [...fresh.filter((p) => p.role === role).slice(0, 2), ...fresh.filter((p) => p.role !== role)] : fresh;
  const sold = shuffled(ref.SEATS, r).slice(0, int(r, 1, most));
  return { nine, transfers: shuffled(sold.map((seat, i) => ({ out: nine[seat].id, in: buys[i]! })), r) };
}

const PAGE_RULES: TransferRules = { freeTransfers: 3, unlimited: false, hitPoints: 6, teamCap: Infinity, minPerRole: { top: 1, jng: 1, mid: 1, bot: 1, sup: 1 }, bank: null };

/** The transfers pressed on Transfers itself: everyone sold, then each bought in turn into the slot he is for. */
function onThePage(nine: ref.Nine, transfers: readonly ref.Transfer[]) {
  const listed = ({ id, team, role, price }: ref.Player): ListPlayer => ({ id, name: id, team, role: RIFT_SLOT_OF[role], priceWon: price, stats: null });
  const squad: SquadPlayer[] = [
    ...ref.SEATS.map((seat) => ({ ...listed(nine[seat]), slot: RIFT_OF[seat] })),
    { id: `coach ${nine.coach.team}`, name: nine.coach.team, team: nine.coach.team, role: "coach", priceWon: 5, stats: null, slot: "coach" },
  ];
  const slotOf = (id: string) => RIFT_OF[ref.seatOf(nine, id)!];
  let plan = EMPTY_PLAN;
  for (const { out } of transfers) plan = remove(squad, plan, slotOf(out)).plan;
  for (const { out, in: bought } of transfers) {
    const step = add(squad, { ...plan, replacing: slotOf(out) }, listed(bought), PAGE_RULES);
    if (step.refused) return { refused: step.toast };
    plan = step.plan;
  }
  return { order: moves(squad, plan).map((move) => move.in!.id), seats: arrangeOnPage(squad, plan) };
}

/** Whether one bought for a starter is left on the bench while one of his role bought after him, for a starter too, starts. */
function firstBoughtSits(nine: ref.Nine, transfers: readonly ref.Transfer[], after: Squad): boolean {
  const forStarters = transfers.filter((one) => ref.isStarter(nine, one.out)).map((one) => one.in);
  const starts = (p: ref.Player) => after.starters.some((one) => one.slot !== "coach" && one.pick.id === p.id);
  return forStarters.some((one, i) => !starts(one) && forStarters.slice(i + 1).some((later) => later.role === one.role && starts(later)));
}

describe("transfers arranged", () => {
  const CASES = 30000;
  test(`who starts, who sits and who gets a sold Captain's C (${CASES} random confirms, page and server)`, () => {
    const r = seeded(SEED + 4);
    const d = differences();
    // The one kind known to differ, held by its own test below.
    const first = differences();
    const seen: Record<string, number> = { compared: 0, refused: 0, silent: 0, soldCaptain: 0, soldSecond: 0, armbandSilent: 0 };
    for (let i = 0; i < CASES; i++) {
      const { nine, transfers } = madeTransfers(r, oneOf([1, 2, 3, 5, 8], r));
      const detail = () => ({ nine: seatsOfNine(nine), transfers: transfers.map((one) => `${ref.seatOf(nine, one.out)} ${one.out} -> ${one.in.id}`) });
      const squad = squadOf(nine);
      const sent = transfers.map((one) => ({ out: pickOf(nine[ref.seatOf(nine, one.out)!]), in: pickOf(one.in) }));
      const spec = answer(() => ref.arrange(nine, transfers));
      const page = onThePage(nine, transfers);
      const legal = transferProblems(squad, sent, NO_CAP).length === 0;
      d.check(transfers.length, "legal", legal, !("refused" in spec), detail);
      d.check(transfers.length, "refused on the page", "refused" in page, !legal, detail);
      if ("refused" in spec || !legal) {
        seen.refused!++;
        continue;
      }
      const after = arrangeByRole(squad, sent);
      if ("order" in page) {
        d.check(transfers.length, "the page's buying order", page.order, transfers.map((one) => one.in.id), detail);
        d.check(transfers.length, "the page's seats beside the server's", ref.SEATS.map((seat) => page.seats![RIFT_OF[seat]].id), seatsOfSquad(after).slice(0, ref.SEATS.length), detail);
      }
      d.check(transfers.length, "still a legal squad", squadProblems(after, NO_CAP), [], detail);
      if ("silent" in spec) {
        seen.silent!++;
        continue;
      }
      seen.compared!++;
      const [code, right] = [seatsOfSquad(after), seatsOfNine(spec.value)];
      (firstBoughtSits(nine, transfers, after) ? first : d).check(transfers.length, "seats", code, right, detail);
      if (JSON.stringify(code) !== JSON.stringify(right)) continue;
      const arms = armsFor(nine, chance(r, 0.6), r);
      const passed = answer(() => ref.armbandsAfterSale(nine, arms, spec.value));
      if (ref.seatOf(spec.value, arms.captain) === null) seen.soldCaptain!++;
      if (arms.second !== null && ref.seatOf(spec.value, arms.second) === null) seen.soldSecond!++;
      const given = passArmband({ squad, armband: armbandOf(arms), buyPrices: new Map() }, after);
      d.check(transfers.length, "legal armbands", armbandProblems(after, given), [], () => ({ ...detail(), arms, given }));
      if ("value" in passed) d.check(transfers.length, "armbands", armsOf(given), passed.value, () => ({ ...detail(), arms, seats: right }));
      else seen.armbandSilent!++;
    }
    expect(Math.min(...Object.values(seen)), JSON.stringify(seen)).toBeGreaterThan(20);
    none(d);
  });
});

describe("two new players of one role, both bought for starters", () => {
  // spec/03, Roles in a transfer (Craig, 23 Dec 2026): "with one place in that role, the one bought first starts".
  const CASES = 30000;
  test(`the one bought first starts (${CASES} random confirms)`, () => {
    const r = seeded(SEED + 4);
    const d = differences();
    for (let i = 0; i < CASES; i++) {
      const { nine, transfers } = madeTransfers(r, oneOf([1, 2, 3, 5, 8], r));
      const spec = answer(() => ref.arrange(nine, transfers));
      if (!("value" in spec)) continue;
      const sent = transfers.map((one) => ({ out: pickOf(nine[ref.seatOf(nine, one.out)!]), in: pickOf(one.in) }));
      const after = arrangeByRole(squadOf(nine), sent);
      if (!firstBoughtSits(nine, transfers, after)) continue;
      d.check(transfers.length, "seats", seatsOfSquad(after), seatsOfNine(spec.value), () => ({ nine: seatsOfNine(nine), transfers: transfers.map((one) => `${ref.seatOf(nine, one.out)} ${one.out} -> ${one.in.id}`) }));
    }
    none(d);
  });

  test("on the database: Zeus sold for Canyon first, then Oner for Cuzz, with Clear on the bench: Canyon starts at jungle", async () => {
    const { confirm, read } = await weekWorld(freeSpending());
    const [zeus, oner] = [SQUAD.starters[0]!.pick, SQUAD.starters[1]!.pick];
    const jungler = (handle: string) => pickOf(LISTED.find((p) => p.id === handle && p.role === "jungle")!);
    const [canyon, cuzz] = [jungler("Canyon"), jungler("Cuzz")];
    await confirm(1, [zeus, canyon], [oner, cuzz]);
    const { squad, armband } = (await read(1))!;
    expect({ seats: seatsOfSquad(squad), captain: armband.captain }).toEqual({
      seats: ["Clear", "Canyon", "Faker", "Ruler", "Delight", "Clozer", "Cuzz", "Hype", "KT"], captain: "Faker",
    });
  });
});

// ---------------------------------------------------------------- the weekly saves, on a database

/** The made-up LCK's players and coaches, as the reference holds them. */
const LISTED: ref.Player[] = MADE_UP_2027.prices[0]!.picks.flatMap(({ team, role, handle, won }) => (role === "coach" ? [] : [{ id: handle!, role: role as PlayerRole, team, price: won }]));
const COACHES = MADE_UP_2027.prices[0]!.picks.filter((p) => p.role === "coach").map((p) => p.team);
/** The weekly world's season with no budget, so any squad can be bought, and Limitless among its buffs. */
function freeSpending(splits?: number[]) {
  const data = withLimitless(season(splits));
  return { ...data, settings: { ...data.settings, budget: null } };
}
const NAME_OF = { doubleCaptain: "Double Captain", remake: "Remake", limitless: "Limitless" } as const;
type Played = keyof typeof NAME_OF;

/** SQUAD, sign-up's, as the reference holds it. */
function signedUpNine(): ref.Nine {
  const of = (pick: Pick) => LISTED.find((p) => p.id === pick.id)!;
  const slot = (name: ref.StarterSlot) => of(SQUAD.starters.find((one) => one.slot === name)!.pick);
  return { ...(Object.fromEntries(STARTERS.map((name) => [name, slot(name)])) as Record<ref.StarterSlot, ref.Player>), bench1: of(SQUAD.bench[0]!), bench2: of(SQUAD.bench[1]!), coach: { team: "KT" } };
}

const REOPENED_MS = 10 * MS_PER_DAY;
const refusedBy = (e: unknown) => (e as { data?: { rule?: string; problems?: { rule: string }[] } }).data;

describe("a manager's weeks saved", () => {
  const MANAGERS = 24;
  const PRESSES = 6;
  test(`swaps, confirms, Undo, buffs, a player's move and three deadlines (${MANAGERS} managers)`, { timeout: 60_000 }, async () => {
    const r = seeded(SEED + 5);
    const d = differences();
    const seen = { swap: 0, confirm: 0, refused: 0, undo: 0, double: 0, cancelled: 0, remake: 0, limitless: 0, moved: 0, overCap: 0, wiped: 0, hits: 0 };
    for (let manager = 0; manager < MANAGERS; manager++) {
      const splits = manager % 3 === 0 ? [1, 1, 2] : [1, 1, 1];
      const w = await weekWorld(freeSpending(splits));
      const listed = LISTED.map((p) => ({ ...p }));
      const byId = new Map(listed.map((p) => [p.id, p]));
      const priceMap = new Map(listed.map((p) => [playerKey(p.id), p.price]));
      let nine = signedUpNine();
      let arms: ref.Armbands = { captain: ref.firstCaptain(nine), second: null };
      const saves: ref.Save[] = [];
      let clock = 0;
      const weeks: ref.Week[] = [];
      const used = new Set<string>();
      let free = 0;
      const log: string[] = ["signed up"];
      for (let number = 1; number <= 3; number++) {
        const split = String(splits[number - 1]);
        let buff: Played | null = null;
        const unlimited = number === 1 || splits[number - 1] !== splits[number - 2];
        const made: { count: number; limitless: boolean; before: { nine: ref.Nine; arms: ref.Armbands } }[] = [];
        const save = () => saves.push({ savedAt: clock++, split, nine, arms, buffWeek: buff === null ? null : { week: number, buff } });
        const paid = () => (unlimited ? 0 : Math.max(0, sum(made.filter((one) => !one.limitless).map((one) => one.count)) - free));
        if (number === 1) save();
        if (number > 1 && unlimited) {
          // A new split starts on nothing (spec/03, Between the splits).
          seen.wiped++;
          d.check(log.length, "a wiped team", await w.read(number), null, () => log);
          // Inside the two weeks its transfers are open (spec/03, Between the splits).
          await patchGameweek(w.t, w.seasonId, number, { deadline: Date.now() + REOPENED_MS });
          nine = nineFrom(listed, r);
          while (ref.teamsOverCap(nine, 2).length > 0) nine = nineFrom(listed, r);
          nine = { ...nine, coach: { team: COACHES.find((team) => ref.SEATS.every((seat) => nine[seat].team !== team))! } };
          const first = await w.saveSplitTeam(number, squadOf(nine));
          arms = { captain: ref.firstCaptain(nine), second: null };
          d.check(log.length, "the new split's Captain", first.captain, arms.captain, () => log);
          save();
          log.push(`week ${number}: a new team, ${seatsOfNine(nine).join()}`);
        }
        if (number === 2 && chance(r, 0.6)) {
          // One of the nine moves to a team he already holds two of, or any other (spec/01, The coach).
          const mover = nine[oneOf(ref.SEATS, r)];
          const team = oneOf([nine.top.team, nine.mid.team, nine.coach.team], r);
          byId.get(mover.id)!.team = team;
          nine = ref.playerMovesTeam(nine, mover.id, team);
          await w.t.run(async (ctx) => {
            for (const row of await ctx.db.query("prices").collect()) if (row.handle === mover.id) await ctx.db.patch(row._id, { team });
          });
          seen.moved++;
          if (ref.teamsOverCap(nine, 2).length > 0) seen.overCap++;
          log.push(`${mover.id} moves to ${team}`);
        }
        for (let step = 0; step < PRESSES; step++) {
          const kind = int(r, 0, 9);
          const all = ref.SEATS.map((seat) => nine[seat]);
          const cap = ref.teamCap("normal", buff);
          if (kind <= 3) {
            // Pick Team, pressed on the page and saved as it sends it.
            const server = (await w.myWeek())!;
            const roleOf = (id: string) => (server.squad.starters.some((one) => one.slot === "coach" && one.pick.id.toLowerCase() === id) ? ("coach" as const) : RIFT_SLOT_OF[all.find((p) => p.id.toLowerCase() === id)!.role]);
            const press = pickReducer(roleOf, (id) => all.find((p) => p.id.toLowerCase() === id)!.price);
            const team = teamOf(server);
            let page: PickState = { saved: team, draft: team, view: "rift" };
            for (let tap = 0; tap < 2; tap++) {
              const pairs = ref.SEATS.flatMap((a) => ref.SEATS.filter((b) => ref.canSwap(nine, nine[a].id, nine[b].id)).map((b) => [nine[a].id, nine[b].id] as const));
              const [a, b] = oneOf(pairs, r);
              page = press(press(page, { type: "select", id: a.toLowerCase() }), { type: "select", id: b.toLowerCase() });
              ({ nine, arms } = ref.swap(nine, arms, a, b));
              log.push(`swap ${a} and ${b}`);
            }
            if (chance(r, 0.4)) {
              const id = oneOf(starterIds(nine), r);
              page = press(page, { type: "makeCaptain", id: id.toLowerCase() });
              arms = ref.makeCaptain(nine, arms, id);
              log.push(`Make Captain ${id}`);
            }
            if (!used.has(`${split} doubleCaptain`) && buff === null && chance(r, 0.4)) {
              page = press(page, { type: "playBuff", buff: "doubleCaptain" });
              const second = answer(() => ref.playDoubleCaptain(nine, arms));
              arms = "value" in second ? second.value : { ...arms, second: priciestStarter(squadOf(nine), priceMap, arms.captain)!.id };
              buff = "doubleCaptain";
              seen.double++;
              log.push(`Double Captain, second ${arms.second}`);
            } else if (buff === "doubleCaptain" && chance(r, 0.4)) {
              page = press(page, { type: "cancelBuff" });
              arms = ref.cancelDoubleCaptain(arms);
              buff = null;
              seen.cancelled++;
              log.push("Double Captain cancelled");
            }
            const sent = sentTeam(page.draft, server);
            await w.saveTeam(number, { ...sent, squad: sent.squad as Squad });
            save();
            seen.swap++;
          } else if (kind <= 6) {
            const sold = shuffled(ref.SEATS, r).slice(0, int(r, 1, 3));
            const held = new Set(all.map((p) => p.id));
            const pickBuys = () => shuffled(listed.filter((p) => !held.has(p.id)), r).slice(0, sold.length);
            let transfers = sold.map((seat, i) => ({ out: nine[seat].id, in: { ...pickBuys()[i]! } }));
            let after = answer(() => ref.arrange(nine, transfers));
            const usable = () => new Set(transfers.map((one) => one.in.id)).size === transfers.length && "value" in after && (chance(r, 0.1) || ref.confirmCap(after.value, cap).ok);
            for (let tries = 0; tries < 60 && !usable(); tries++) {
              const buys = pickBuys();
              transfers = sold.map((seat, i) => ({ out: nine[seat].id, in: { ...buys[i]! } }));
              after = answer(() => ref.arrange(nine, transfers));
            }
            if (!("value" in after) || new Set(transfers.map((one) => one.in.id)).size !== transfers.length) continue;
            const sent = transfers.map((one) => [pickOf(all.find((p) => p.id === one.out)!), pickOf(one.in)] as [Pick, Pick]);
            if (firstBoughtSits(nine, transfers, arrangeByRole(squadOf(nine), sent.map(([out, into]) => ({ out, in: into }))))) continue;
            const newArms = answer(() => ref.armbandsAfterSale(nine, arms, (after as { value: ref.Nine }).value));
            if (!("value" in newArms)) {
              continue;
            }
            log.push(`week ${number}: ${transfers.map((one) => `${one.out} -> ${one.in.id}`).join(", ")}`);
            const spec = ref.confirmCap(after.value, cap).ok;
            const code = await w.confirm(number, ...sent).then(() => true, (e: unknown) => (refusedBy(e)?.problems?.every((one) => one.rule === "overTeamCap") ? false : Promise.reject(e)));
            d.check(log.length, "a confirm goes through", code, spec, () => log);
            if (!spec || !code) {
              seen.refused++;
              continue;
            }
            made.push({ count: transfers.length, limitless: buff === "limitless", before: { nine, arms } });
            [nine, arms] = [after.value, newArms.value];
            save();
            seen.confirm++;
          } else if (kind === 7) {
            const latest = made.at(-1);
            // With Double Captain played or cancelled since, only its first Captain is settled.
            if (latest === undefined || (buff === "limitless" && !latest.limitless) || (latest.before.arms.second === null) !== (arms.second === null)) continue;
            await w.undo(number, made.length);
            ({ nine, arms } = ref.undoConfirm(latest.before));
            made.pop();
            save();
            seen.undo++;
            log.push("Undo");
          } else if (!unlimited && buff === null) {
            const next: Played = kind === 8 ? "remake" : "limitless";
            if (used.has(`${split} ${next}`)) continue;
            await w.buff(number, NAME_OF[next]);
            buff = next;
            used.add(`${split} ${next}`);
            save();
            seen[next]++;
            log.push(`week ${number}: ${NAME_OF[next]}`);
          }
          const server = (await w.myWeek())!;
          d.check(log.length, "the open week", [seatsOfSquad(server.squad), armsOf(server.armband), server.buff, server.transfers.hits], [seatsOfNine(nine), arms, buff === null ? null : NAME_OF[buff], buff === "remake" ? 0 : paid()], () => log.slice(-8));
          d.check(log.length, "each on his team", allPicks(server.squad).map((p) => p.teamId), allPicks(squadOf(nine)).map((p) => p.teamId), () => log.slice(-8));
        }
        if (buff === "doubleCaptain") used.add(`${split} doubleCaptain`);

        // The deadline: what the week scores.
        weeks.push({ number, split, deadline: clock++ });
        await w.pass(number);
        for (const week of weeks) {
          const spec = ref.saveForWeek(saves, week);
          const stored = await w.t.run(async (ctx) => {
            const entry = (await ctx.db.get(w.entry))!;
            const data = (await ctx.db.get(entry.season))!;
            return (await entryWeek(ctx, await settledGameweeksOf(ctx, data), entry, week.number, data.settings.buffs, "Asia/Seoul"))!.week;
          });
          d.check(log.length, `week ${week.number} as it scores`, [seatsOfSquad(stored.squad), armsOf(stored.armband), stored.buff?.effect ?? null], [seatsOfNine(spec!.nine), spec!.arms, buffOf(spec!.buff)?.effect ?? null], () => log);
          if (week.number !== number) continue;
          const extra = paid();
          if (extra > 0) seen.hits++;
          const players: ref.WeekOfPlayers = Object.fromEntries(ref.SEATS.map((seat) => [spec!.nine[seat].id, chance(r, 0.35) ? undefined : { games: 2, points: oneOf(POINTS, r) }]));
          const points = new Map([...Object.entries(players).flatMap(([id, one]) => (one ? [[playerKey(id), one.points] as const] : [])), [coachKey(spec!.nine.coach.team), 4] as const]);
          const right = ref.teamWeek({ ...spec!, players, coachPoints: 4, extraTransfers: extra, weekFinal: true });
          const scored = scoreLineup(stored, { weekPoints: points, played: new Set(points.keys()) }, RULES, true);
          d.check(log.length, "the stored week's total", [scored.total, scored.captainPoints], [right.total, right.captainPoints], () => log);
        }
        const count = sum(made.filter((one) => !one.limitless).map((one) => one.count));
        free = unlimited ? 3 : Math.min(3, (buff === "remake" ? free : Math.max(0, free - count)) + 1);
        const next = ref.saveForWeek(saves, { number: number + 1, split, deadline: Infinity })!;
        ({ nine } = next);
        // Limitless's squad is the week's alone; a player who has moved since is on his new team in the one that is back.
        nine = { ...(Object.fromEntries(ref.SEATS.map((seat) => [seat, { ...byId.get(nine[seat].id)! }])) as Record<ref.Seat, ref.Player>), coach: nine.coach };
        arms = next.arms;
        log.push(`week ${number} over`);
      }
    }
    expect(Math.min(...Object.values(seen)), JSON.stringify(seen)).toBeGreaterThan(0);
    none(d);
  });
});

// ---------------------------------------------------------------- the week's points stored

describe("a gameweek's points stored", () => {
  const ENTRIES = 80;
  test(`${ENTRIES} random squads from a series' two teams and one with no game, live and then final`, { timeout: 60_000 }, async () => {
    const r = seeded(SEED + 6);
    const d = differences();
    const w = await pointsWorld();
    const { scored, multiplier, pool } = await w.t.run(async (ctx) => {
      const { games, rules, codes } = await storedWeekSeries(ctx, w.season, 1);
      const pool: ref.Player[] = [];
      for (const one of await ctx.db.query("gameLineups").collect()) {
        const id = (await ctx.db.get(one.player))!.handle;
        if (!pool.some((p) => p.id === id)) pool.push({ id, role: one.role, team: codes.get(one.team)!, price: 5 });
      }
      const { gamePoints, weekPoints } = pickWeekPoints(games, rules);
      return { scored: { games: [...gamePoints].map(([key, list]) => ({ key, games: list.length })), points: [...weekPoints].map(([key, week]) => ({ key, week })) }, multiplier: rules.captainMultiplier, pool };
    });
    const gamesOf = new Map(scored.games.map((one) => [one.key, one.games]));
    const pointsOf = new Map(scored.points.map((one) => [one.key, one.week]));
    const idle: ref.Player[] = ref.ROLES.flatMap((role) => [1, 2, 3].map((i) => ({ id: `Idle ${role} ${i}`, role, team: "T1", price: 5 })));
    await w.t.run(async (ctx) => {
      const priced = new Set((await ctx.db.query("prices").collect()).map((row) => row.handle));
      for (const { id, role, team } of [...pool, ...idle]) if (!priced.has(id)) await ctx.db.insert("prices", { season: w.season, fromGameweek: 1, team, role, handle: id, won: 10 });
      for (const team of ["BRO", "KRX", "T1"]) await ctx.db.insert("prices", { season: w.season, fromGameweek: 1, team, role: "coach", won: 10 });
    });
    const entries = [];
    for (let i = 0; i < ENTRIES; i++) {
      const some = [...pool.filter(() => chance(r, 0.7)), ...idle];
      const nine = { ...nineFrom(some, r), coach: { team: oneOf(["BRO", "KRX", "T1"], r) } };
      const buff = oneOf<ref.Buff>([null, null, "doubleCaptain", "benchScores"], r);
      const arms = armsFor(nine, buff === "doubleCaptain", r);
      const rows = [...ref.SEATS.map((seat) => [seat.startsWith("bench") ? "bench" : seat, nine[seat].team, nine[seat].role, nine[seat].id, [arms.captain, arms.second].includes(nine[seat].id)] as const), ["coach", nine.coach.team, "coach", undefined, false] as const];
      const rank = (id: string | undefined) => (id === arms.captain ? 0 : id === arms.second ? 1 : 2);
      rows.sort((a, b) => rank(a[3]) - rank(b[3]));
      const id = await w.entry(`Team ${i}`, rows.map((row) => [...row]) as never, 1, buff === null ? undefined : buff === "doubleCaptain" ? "Double Captain" : "Bench Boost");
      entries.push({ id, nine, arms, buff });
    }
    // The season's file has its made-up first weeks over already.
    await patchGameweek(w.t, w.season, 1, { state: "live" });
    for (const weekFinal of [false, true]) {
      await w.t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season: w.season, gameweek: 1, cursor: null, last: weekFinal });
      for (const { id, nine, arms, buff } of entries) {
        const row = await w.t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", id).eq("gameweek", 1)).unique());
        const players: ref.WeekOfPlayers = Object.fromEntries(ref.SEATS.map((seat) => {
          const key = playerKey(nine[seat].id);
          return [nine[seat].id, gamesOf.has(key) ? { games: gamesOf.get(key)!, points: pointsOf.get(key)! } : undefined];
        }));
        const right = ref.teamWeek({ nine, arms, buff, players, coachPoints: pointsOf.get(coachKey(nine.coach.team)) ?? 0, extraTransfers: 0, weekFinal });
        d.check(1, "stored", [row!.points, row!.captainPoints], [right.total, right.captainPoints], () => ({ nine: seatsOfNine(nine), arms, buff, weekFinal, subs: right.subs }));
      }
    }
    expect(multiplier).toBe(ref.RULES.captain);
    none(d);
  });
});
