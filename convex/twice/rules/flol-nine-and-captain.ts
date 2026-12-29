// Flol: from a saved nine to a team's total. Written from the spec alone (SPEC.md, spec/*.md),
// without sight of the project's code or tests. Imports nothing.
//
// The spec has no rule numbers, so an ID here is the file and its heading: "spec/01 Auto-subs".
// "FPL" beside an ID means that file is silent and its own first line ("where this file is silent
// the rule is FPL's, or FPL's logic") gives the rule.
//
// Two kinds of error:
//   Error("silent: ...")   the spec doesn't settle this case; the reference won't answer.
//   Error("refused: ...")  the spec forbids it, or the input can't happen under the spec.

// ------------------------------------------------------------------ values (spec: data, not code)

export const RULES = {
  bestGames: 2, //            spec/05 How it works: a series scores the best 2 games
  captain: 1.5, //            spec/05 The Captain
  doubleCaptain: 2, //        spec/06 The buffs: both score x2
  coachBuff: 3, //            spec/06 The effects: coach x3, kept but unused
  seriesWin: 3, //            spec/05 The coach
  seriesLoss: -1, //          spec/05 The coach
  hit: 6, //                  spec/03 Free transfers: each transfer beyond the free ones is -6
  capNormal: 2, //            spec/10 Knockouts
  capKnockout: 3, //          spec/10 Knockouts
  finalAfterMs: 3 * 60 * 60 * 1000, // spec/11 Final: 3 hours after the series ends
};

// ------------------------------------------------------------------ shapes

export type Role = "top" | "jungle" | "mid" | "bot" | "support";
export type StarterSlot = Role | "flex"; // the six who can be Captain
export type Seat = StarterSlot | "bench1" | "bench2"; // every seat a player can hold

export const ROLES: Role[] = ["top", "jungle", "mid", "bot", "support"];
export const SIX: StarterSlot[] = ["top", "jungle", "mid", "bot", "support", "flex"];
export const SEATS: Seat[] = [...SIX, "bench1", "bench2"];

/** role = his listed role on his team's roster; team = the team whose cap he counts towards. */
export type Player = { id: string; role: Role; team: string; price: number };
/** The coach is the team, so his id is the team's; the head coach's name is never part of it. */
export type Coach = { team: string };
export type Nine = Record<Seat, Player> & { coach: Coach };
/** second is only ever set while Double Captain is on. There is no vice-captain (spec/04 The name). */
export type Armbands = { captain: string; second: string | null };

export type Buff =
  | "doubleCaptain"
  | "remake"
  | "limitless"
  | "coachTriple" // effect kept, in no 2027 buff (spec/06 Buffs are data, Dropped)
  | "benchScores" // effect kept, in no 2027 buff (spec/06 Buffs are data, Dropped)
  | null;

const refuse = (why: string): never => {
  throw new Error(`refused: ${why}`);
};
const silent = (what: string): never => {
  throw new Error(`silent: ${what}`);
};

export function seatOf(nine: Nine, id: string): Seat | null {
  return SEATS.find((s) => nine[s].id === id) ?? null;
}
export function isStarter(nine: Nine, id: string): boolean {
  return SIX.some((s) => nine[s].id === id);
}

// ------------------------------------------------------------------ roles

/** spec/01 Roles: the slot follows the listed role, never the role played on the day.
 *  Example: a mid stand-in who jungles one game still fills a mid slot.
 *  (The role played matters only to kills and deaths, spec/05 The player table.) */
export function slotRole(listed: Role, _playedOnTheDay: Role): Role {
  return listed;
}

/** spec/01 Roles says the slot follows the roster's listed role, but not what becomes of a nine
 *  already saved when the roster re-lists him (say top to jungle). */
export function listedRoleForSavedNine(whenSaved: Role, onRosterNow: Role): Role {
  if (whenSaved === onRosterNow) return whenSaved;
  return silent(
    "a player's listed role changes while he is in a saved squad: whether he keeps his old slot, " +
      "scores in it, or comes off the bench as the old or the new role",
  );
}

// ------------------------------------------------------------------ the nine

/** spec/01 The squad, Roles; spec/04 The armband. Every reason a nine isn't legal; [] when it is.
 *  The team cap isn't here: a saved nine may be over it after a player's move (see confirmCap). */
export function nineProblems(nine: Nine, arms: Armbands, buff: Buff): string[] {
  const out: string[] = [];
  // spec/01 The squad: one per role, a flex of any role, never the coach, a bench of any roles.
  for (const r of ROLES) if (nine[r].role !== r) out.push(`${r} slot holds a ${nine[r].role}`);
  // spec/01 The squad: at least one player of each role in the squad. Same roles past that are free.
  for (const r of missingRoles(SEATS.map((s) => nine[s]))) out.push(`no ${r} in the squad`);
  // FPL: nobody can be held twice.
  if (new Set(SEATS.map((s) => nine[s].id)).size !== SEATS.length) out.push("a player held twice");
  // spec/04 The armband: from the six starting players, never the coach, never the bench.
  if (!isStarter(nine, arms.captain)) out.push("the Captain isn't one of the six starters");
  // spec/04 The armband, spec/06: a second Captain only under Double Captain, by the same rules.
  if (buff === "doubleCaptain") {
    if (arms.second === null) out.push("Double Captain with no second Captain");
    else if (!isStarter(nine, arms.second)) out.push("the second Captain isn't one of the six");
    else if (arms.second === arms.captain) out.push("one player wears both armbands");
  } else if (arms.second !== null) out.push("a second Captain without Double Captain");
  return out;
}

/** spec/01 The squad: at least one player of each role. */
export function missingRoles(players: Player[]): Role[] {
  return ROLES.filter((r) => !players.some((p) => p.role === r));
}

// ------------------------------------------------------------------ the team cap and a player's move

/** spec/10 Knockouts; spec/06 Limitless (no cap that week). null = no cap. */
export function teamCap(stage: "normal" | "knockout", buff: Buff): number | null {
  if (buff === "limitless") return null;
  return stage === "knockout" ? RULES.capKnockout : RULES.capNormal;
}

/** spec/01 The coach: the coach counts towards the cap. spec/01 Academy players: they count as
 *  their LCK team, so `team` is already the LCK team. Teams over the cap, by name. */
export function teamsOverCap(nine: Nine, cap: number | null): string[] {
  if (cap === null) return [];
  const count = new Map<string, number>();
  for (const t of [...SEATS.map((s) => nine[s].team), nine.coach.team])
    count.set(t, (count.get(t) ?? 0) + 1);
  return [...count].filter(([, n]) => n > cap).map(([t]) => t).sort();
}

/** spec/01 The coach: if a player moves team mid-split, every squad holding him keeps him, even over
 *  the cap. He keeps his seat and his armband; only his team changes. */
export function playerMovesTeam(nine: Nine, id: string, newTeam: string): Nine {
  const out = { ...nine };
  for (const s of SEATS) if (out[s].id === id) out[s] = { ...out[s], team: newTeam };
  return out;
}

/** spec/01 The coach: the next confirm of transfers is refused unless it brings the team back within
 *  the cap. `after` is the nine the confirm would leave. A Pick Team save isn't a confirm. */
export function confirmCap(after: Nine, cap: number | null): { ok: boolean; over: string[] } {
  const over = teamsOverCap(after, cap);
  return { ok: over.length === 0, over };
}

/** spec/01 The coach: if a team changes head coach, the pick stays and shows the new one.
 *  The pick is the team, so nothing in the nine changes. */
export function headCoachChanges(nine: Nine, _team: string, _newCoach: string): Nine {
  return nine;
}

// ------------------------------------------------------------------ swaps on Pick Team

/** spec/01 The squad: a role starter swaps with a bench player or the Flex of his role; the bench
 *  two swap order; a swap can start from any of them. The Flex takes a bench player of any role.
 *  There is no bench coach, so the coach never swaps. */
export function canSwap(nine: Nine, a: string, b: string): boolean {
  const sa = seatOf(nine, a);
  const sb = seatOf(nine, b);
  if (sa === null || sb === null || sa === sb) return false;
  const fits = (p: Player, s: Seat) => s === "flex" || s === "bench1" || s === "bench2" || p.role === s;
  return fits(nine[sa], sb) && fits(nine[sb], sa);
}

/** spec/04 The armband: benching the Captain passes the armband to the player who comes on. A
 *  Captain who only moves between his role and the Flex is still starting and keeps it. Under Double
 *  Captain the second is by the same rules. */
export function swap(nine: Nine, arms: Armbands, a: string, b: string): { nine: Nine; arms: Armbands } {
  if (!canSwap(nine, a, b)) refuse(`${a} and ${b} can't trade places`);
  const sa = seatOf(nine, a) as Seat;
  const sb = seatOf(nine, b) as Seat;
  const next: Nine = { ...nine, [sa]: nine[sb], [sb]: nine[sa] };
  const pass = (wearer: string): string => {
    if (isStarter(next, wearer)) return wearer;
    return wearer === a ? b : a; // he went off, so the other of the two came on
  };
  return {
    nine: next,
    arms: { captain: pass(arms.captain), second: arms.second === null ? null : pass(arms.second) },
  };
}

// ------------------------------------------------------------------ naming a Captain

/** spec/09 Signing up: a new team's Captain is its highest-priced starter; a tie goes to the first
 *  in the lineup, top to flex. Never the coach (spec/04). */
export function firstCaptain(nine: Nine): string {
  let best: Player = nine[SIX[0]];
  for (const s of SIX) if (nine[s].price > best.price) best = nine[s];
  return best.id;
}

/** spec/04 The armband: Make Captain moves the first C, to any of the six, one with no series this
 *  week included (spec/12 Pick Team). spec/06 The buffs: on the second Captain it swaps the two. */
export function makeCaptain(nine: Nine, arms: Armbands, id: string): Armbands {
  if (!isStarter(nine, id)) return refuse("only one of the six starters can be Captain");
  if (id === arms.second) return { captain: id, second: arms.captain };
  return { captain: id, second: arms.second };
}

/** spec/04 The armband: while Double Captain is on, every starter who isn't the Captain can be made
 *  the second. */
export function makeSecondCaptain(nine: Nine, arms: Armbands, id: string): Armbands {
  if (arms.second === null) return refuse("no second Captain without Double Captain");
  if (!isStarter(nine, id)) return refuse("only one of the six starters can be second Captain");
  if (id === arms.captain) return refuse("the Captain can't be the second Captain too");
  return { captain: arms.captain, second: id };
}

/** spec/04 The armband: playing Double Captain puts the second C on the priciest starter who isn't
 *  Captain. */
export function playDoubleCaptain(nine: Nine, arms: Armbands): Armbands {
  const others = SIX.map((s) => nine[s]).filter((p) => p.id !== arms.captain);
  const top = Math.max(...others.map((p) => p.price));
  const dearest = others.filter((p) => p.price === top);
  if (dearest.length > 1)
    return silent(
      "Double Captain goes on and two starters tie as the priciest who isn't Captain " +
        "(spec/09 breaks a price tie top to flex, but only for a new team's first Captain)",
    );
  return { captain: arms.captain, second: dearest[0].id };
}

/** spec/04 The armband: cancelling before the deadline takes the second C off, the first stays. */
export function cancelDoubleCaptain(arms: Armbands): Armbands {
  return { captain: arms.captain, second: null };
}

// ------------------------------------------------------------------ transfers: seats, then the armband

/** One confirm's net swaps, in the order they were bought. */
export type Transfer = { out: string; in: Player };

/** spec/03 Roles in a transfer: how Flol seats the squad after a confirm.
 *  The coach is swapped only for a coach, so he isn't part of this. */
export function arrange(nine: Nine, transfers: Transfer[]): Nine {
  type New = { p: Player; order: number; from: Seat; forStarter: boolean };
  const news: New[] = transfers.map((t, order) => {
    const from = seatOf(nine, t.out);
    if (from === null) return refuse(`${t.out} isn't in the squad`);
    return { p: t.in, order, from, forStarter: from !== "bench1" && from !== "bench2" };
  });
  if (new Set(news.map((n) => n.from)).size !== news.length) refuse("one player sold twice");

  const seat = {} as Record<Seat, Player | null>;
  for (const s of SEATS) seat[s] = news.some((n) => n.from === s) ? null : nine[s];
  const held = [...SEATS.flatMap((s) => (seat[s] ? [seat[s] as Player] : [])), ...news.map((n) => n.p)];
  if (new Set(held.map((p) => p.id)).size !== SEATS.length) refuse("a player held twice");
  const missing = missingRoles(held); // spec/03: legal as long as one of each role is still held
  if (missing.length > 0) refuse(`no ${missing.join(", ")} left in the squad`);

  let left = [...news];
  const take = (n: New): Player => {
    left = left.filter((x) => x !== n);
    return n.p;
  };

  // A starter already in his role slot keeps his place. An empty role slot takes a new player of
  // that role first, then the bench in bench order, and the flex last.
  for (const r of ROLES) {
    if (seat[r] !== null) continue;
    const mine = left.filter((n) => n.p.role === r);
    const forStarters = mine.filter((n) => n.forStarter).sort((a, b) => a.order - b.order);
    if (forStarters.length > 0) {
      // Bought for a starter beats bought for the bench; both for starters, the first bought.
      seat[r] = take(forStarters[0]);
    } else if (mine.length === 1) {
      seat[r] = take(mine[0]);
    } else if (mine.length > 1) {
      silent(`two new players of one role, both bought for bench players, with the ${r} slot empty`);
    } else {
      const from = (["bench1", "bench2", "flex"] as Seat[]).find((s) => seat[s]?.role === r) as Seat;
      seat[r] = seat[from];
      seat[from] = null;
    }
  }

  // New players left over fill the flex before the bench.
  if (seat.flex === null) {
    const forStarters = left.filter((n) => n.forStarter).sort((a, b) => a.order - b.order);
    if (forStarters.length > 0) {
      if (forStarters.some((n) => n.p.role !== forStarters[0].p.role))
        silent("two new players of different roles, both bought for starters, with only the flex open");
      seat.flex = take(forStarters[0]);
    } else if (left.length === 1) {
      seat.flex = take(left[0]);
    } else {
      silent("two new players, both bought for bench players, with only the flex open");
    }
  }

  // The bench. One bought for a bench player sits in the place of the one he replaced (FPL); one
  // left over takes the place that is left (spec/03's example: the new mid takes his bench spot).
  for (const n of [...left])
    if ((n.from === "bench1" || n.from === "bench2") && seat[n.from] === null) seat[n.from] = take(n);
  if (left.length > 1) silent("two new players bought for starters both land on the bench: who is bench 1");
  if (left.length === 1) {
    const empty = (["bench1", "bench2"] as Seat[]).find((s) => seat[s] === null) as Seat;
    seat[empty] = take(left[0]);
  }
  // "With one place in that role, the one bought first starts" is about who starts. When both do, one
  // in the role slot and one in the flex, which of them has which isn't said.
  const inFlex = news.find((n) => n.p === seat.flex);
  if (inFlex?.forStarter && news.some((n) => n !== inFlex && n.forStarter && n.p === seat[inFlex.p.role]))
    silent("two new players of one role, both bought for starters, both starting: who has the role slot, who the flex");
  return { ...(seat as Record<Seat, Player>), coach: nine.coach };
}

/** spec/04 The armband: selling a Captain passes his armband to whoever starts in his slot once the
 *  squad is arranged. If that is the first Captain (the second was sold and the first moved into the
 *  slot), it goes to whoever takes the seat the first Captain left. Holds for Flol's own sales too
 *  (spec/03 The cap dropping inside a split). */
export function armbandsAfterSale(before: Nine, arms: Armbands, after: Nine): Armbands {
  const stillHeld = (id: string) => seatOf(after, id) !== null;
  const oldSlot = (id: string) => seatOf(before, id) as StarterSlot;

  const captain = stillHeld(arms.captain) ? arms.captain : after[oldSlot(arms.captain)].id;
  if (arms.second === null) return { captain, second: null };

  if (!stillHeld(arms.captain) && captain === arms.second)
    return silent("the first Captain is sold and the second Captain moves into his slot");

  let second = arms.second;
  if (!stillHeld(arms.second)) {
    second = after[oldSlot(arms.second)].id;
    if (second === captain) second = after[oldSlot(arms.captain)].id;
  }
  return { captain, second };
}

/** spec/03 Undoing a transfer: Undo puts the squad back exactly as before the confirm, the Captain
 *  included. */
export function undoConfirm<T>(beforeTheConfirm: T): T {
  return beforeTheConfirm;
}

// ------------------------------------------------------------------ which save scores the week

export type Save = {
  savedAt: number;
  split: string; // unique across seasons; the LCK Cup is a split of its own (spec/10)
  nine: Nine;
  arms: Armbands;
  /** The week this save's one-week buff belongs to; null with none. */
  buffWeek: { week: number; buff: Exclude<Buff, null> } | null;
};
export type Week = { number: number; split: string; deadline: number };

/** The nine a week scores, or null when the team has none for it.
 *  - The last save before the deadline; with no new one the last still stands (FPL).
 *  - Saves made before a moved deadline stand, so pass the deadline as it ended up (spec/10
 *    Gameweeks). A week is live from its deadline, so a save at that moment is too late.
 *  - A new split starts on nothing: the old team is wiped (spec/03 Between the splits).
 *  - A Limitless squad is for its week alone; then the squad saved before it is back (spec/06).
 *  - Double Captain is for one week; the first Captain stays (spec/04, spec/06). */
export function saveForWeek(saves: Save[], week: Week): { nine: Nine; arms: Armbands; buff: Buff } | null {
  let last: Save | null = null;
  for (const s of saves) {
    if (s.split !== week.split || s.savedAt >= week.deadline) continue;
    if (s.buffWeek?.buff === "limitless" && s.buffWeek.week !== week.number) continue;
    if (last === null || s.savedAt >= last.savedAt) last = s;
  }
  if (last === null) return null;
  const buff = last.buffWeek?.week === week.number ? last.buffWeek.buff : null;
  const arms = buff === "doubleCaptain" ? last.arms : { captain: last.arms.captain, second: null };
  return { nine: last.nine, arms, buff };
}

// ------------------------------------------------------------------ which games count, and for how much

/** spec/10 Gameweeks: a series counts in the gameweek it is played, wherever it was scheduled; one
 *  before the season's first deadline counts for nobody (null). Deadlines ascending; the answer is
 *  the index of its week. */
export function weekOfSeries(startedAt: number, endedAt: number, deadlines: number[]): number | null {
  const at = (t: number) => deadlines.filter((d) => d <= t).length - 1;
  if (at(startedAt) !== at(endedAt)) return silent("a series still being played when a deadline passes");
  return at(startedAt) < 0 ? null : at(startedAt);
}

/** One game a player played in, already scored by spec/05's table (by the role he played in it). */
export type PlayedGame = { points: number; replacedByRemake?: boolean };
/** One player's games in one of the week's series; [] when he sat it out or it was forfeited. */
export type PlayerSeries = { games: PlayedGame[] };
export type PlayerWeek = { games: number; points: number };

const bestTwo = (points: number[]): number =>
  [...points].sort((a, b) => b - a).slice(0, RULES.bestGames).reduce((a, b) => a + b, 0);

/** spec/05 How it works: each series scores his best 2 games. spec/10 Gameweeks: every series he
 *  plays in the week counts, for whichever team he played it (spec/01: a moved player is kept).
 *  spec/11 Final: only the remake of a remade game counts, so the game it replaces isn't one played.
 *  spec/05 The coach: a forfeited series has no games. */
export function playerWeek(series: PlayerSeries[]): PlayerWeek {
  let games = 0;
  let points = 0;
  for (const s of series) {
    const counted = s.games.filter((g) => !g.replacedByRemake);
    games += counted.length;
    points += bestTwo(counted.map((g) => g.points));
  }
  return { games, points };
}

/** One series of the coach's team. games = each game's coach lines, already scored. */
export type CoachSeries = {
  games: PlayedGame[];
  result: "won" | "lost" | "undecided";
  final: boolean;
};

/** spec/05 The coach: the best 2 games, then +3 for the series or -1. A forfeit has no games and
 *  still scores the +3 or -1. It can go below 0. */
export function coachSeriesPoints(s: CoachSeries): number {
  const games = bestTwo(s.games.filter((g) => !g.replacedByRemake).map((g) => g.points));
  if (s.result === "undecided") return games;
  if (!s.final)
    return silent("a series is over but not final: whether the coach's +3 or -1 already shows live");
  return games + (s.result === "won" ? RULES.seriesWin : RULES.seriesLoss);
}

/** spec/01 The coach: the team's play, never its players' points; no series in the week is 0. */
export function coachWeek(series: CoachSeries[]): number {
  return series.reduce((sum, s) => sum + coachSeriesPoints(s), 0);
}

// ------------------------------------------------------------------ auto-subs

export type WeekOfPlayers = Record<string, PlayerWeek | undefined>;

/** A player with nothing recorded had no game. Playing and scoring 0 is still playing. */
export function played(week: WeekOfPlayers, id: string): boolean {
  return (week[id]?.games ?? 0) > 0;
}

export type Sub = { slot: StarterSlot; off: string; on: string; benchSeat: "bench1" | "bench2" };

/** spec/01 Auto-subs. Bench 1 then bench 2: one who played no game is skipped; the other takes the
 *  first open slot he fits, his own role before the flex. A slot is open when its starter played no
 *  game. The flex starter never slides into a role slot to make room: a bench player "comes on only
 *  into his own role or the flex slot". The coach has no sub (no bench coach). */
export function autoSubs(nine: Nine, week: WeekOfPlayers): Sub[] {
  const open = new Set<StarterSlot>(SIX.filter((s) => !played(week, nine[s].id)));
  const subs: Sub[] = [];
  for (const benchSeat of ["bench1", "bench2"] as const) {
    const p = nine[benchSeat];
    if (!played(week, p.id)) continue;
    const slot: StarterSlot | null = open.has(p.role) ? p.role : open.has("flex") ? "flex" : null;
    if (slot === null) continue;
    open.delete(slot);
    subs.push({ slot, off: nine[slot].id, on: p.id, benchSeat });
  }
  return subs;
}

/** spec/12 The pages, Points: the sub stands in the slot he fills, the starter takes his place on
 *  the bench. */
export function nineAfterSubs(nine: Nine, subs: Sub[]): Nine {
  const out = { ...nine };
  for (const s of subs) {
    out[s.slot] = nine[s.benchSeat];
    out[s.benchSeat] = nine[s.slot];
  }
  return out;
}

// ------------------------------------------------------------------ the Captain's points

/** spec/05 The Captain: x1.5 rounded towards zero (9 is 13, -3 is -4), taken once on his points for
 *  the week. spec/06 Double Captain: x2 for both. */
export function multiplied(weekPoints: number, times: number): number {
  const n = Math.trunc(weekPoints * times);
  return n === 0 ? 0 : n; // never -0
}

/** What a scoring player's week is multiplied by. An auto-sub who came on for the Captain gets 1:
 *  if the Captain plays no game, nobody takes the multiplier (spec/04), and under Double Captain
 *  nobody steps in for either, while the other keeps x2 (spec/06). */
export function timesFor(id: string, arms: Armbands, buff: Buff): number {
  if (buff === "doubleCaptain")
    return id === arms.captain || id === arms.second ? RULES.doubleCaptain : 1;
  return id === arms.captain ? RULES.captain : 1;
}

// ------------------------------------------------------------------ the team's total

/** spec/03 Free transfers: -6 for each transfer past the free ones. spec/06 Remake: the week's are
 *  all free, those before it too. spec/06 Limitless: its own are free, one confirmed before it still
 *  costs, so count only those in extraTransfers. */
export function hitCost(extraTransfers: number, buff: Buff): number {
  return buff === "remake" ? 0 : extraTransfers * RULES.hit;
}

export type TeamWeekInput = {
  nine: Nine;
  arms: Armbands;
  buff: Buff;
  players: WeekOfPlayers;
  coachPoints: number; // coachWeek()
  extraTransfers: number;
  /** Every series of the week final. Auto-subs are made only then (spec/10 Gameweeks). */
  weekFinal: boolean;
};
export type Line = { slot: Seat | "coach"; id: string; points: number; times: number; counts: number };
export type TeamWeek = {
  subs: Sub[];
  lines: Line[]; // the seven who scored, then the bench if a buff scores it
  points: number; // before hits
  hit: number;
  total: number; // after hits: what goes to the tables and the Average (spec/12 Points)
  captainPoints: number; // spec/08 Tables: the tie-break, multiplier included, both under Double Captain
};

/** spec/01 The squad: all seven starters score, the bench only through auto-subs (spec/06 Dropped). */
export function teamWeek(i: TeamWeekInput): TeamWeek {
  const problems = nineProblems(i.nine, i.arms, i.buff);
  if (problems.length > 0) refuse(problems.join("; "));

  const subs = i.weekFinal ? autoSubs(i.nine, i.players) : [];
  const stood = nineAfterSubs(i.nine, subs);
  const lineFor = (slot: Seat): Line => {
    const id = stood[slot].id;
    const points = played(i.players, id) ? (i.players[id] as PlayerWeek).points : 0;
    const times = timesFor(id, i.arms, i.buff);
    return { slot, id, points, times, counts: multiplied(points, times) };
  };
  const lines = SIX.map(lineFor);
  // spec/04: never the coach, so the Captain's multiplier never reaches him.
  const coachTimes = i.buff === "coachTriple" ? RULES.coachBuff : 1;
  lines.push({
    slot: "coach",
    id: i.nine.coach.team,
    points: i.coachPoints,
    times: coachTimes,
    counts: multiplied(i.coachPoints, coachTimes),
  });
  if (i.buff === "benchScores") lines.push(lineFor("bench1"), lineFor("bench2"));

  const points = lines.reduce((sum, l) => sum + l.counts, 0);
  const hit = hitCost(i.extraTransfers, i.buff);
  const captainPoints = lines
    .filter((l) => l.slot !== "coach" && (l.id === i.arms.captain || l.id === i.arms.second))
    .reduce((sum, l) => sum + l.counts, 0);
  return { subs, lines, points, hit, total: points - hit, captainPoints };
}

/** spec/03 Between the splits, spec/09 Joining late: a week the team has no nine for is 0. */
export function totalForWeek(input: TeamWeekInput | null): number {
  return input === null ? 0 : teamWeek(input).total;
}

/** spec/08 Tables: a table's total is the points of the weeks it counts. */
export function totalOverWeeks(weekTotals: number[]): number {
  return weekTotals.reduce((a, b) => a + b, 0);
}

/** spec/12 Points: "a small line beside the total says what it cost". Whether the big total beside
 *  that line already has the hit taken off isn't said. (The tables and the Average are after hits.) */
export function pointsPageTotal(w: TeamWeek): number {
  if (w.hit === 0) return w.points;
  return silent("the Points page's total in a week with a hit: before or after the -6");
}

// ------------------------------------------------------------------ provisional, then final

export type SeriesClock = { endedAt: number | null; settledDataIn: boolean };

/** spec/11 Final: 3 hours after it ends, or when the settled data lands if that is later. (The sim's
 *  series are final at once: pass 0.) */
export function seriesFinal(s: SeriesClock, now: number, afterMs: number = RULES.finalAfterMs): boolean {
  return s.endedAt !== null && s.settledDataIn && now >= s.endedAt + afterMs;
}

/** spec/10 Gameweeks: live from its deadline, final once its last series is; its auto-subs settle
 *  then. A postponed series belongs to the week it is played in, so leave it out of this one. */
export function weekState(
  deadline: number,
  series: SeriesClock[],
  now: number,
  afterMs: number = RULES.finalAfterMs,
): "open" | "live" | "final" {
  if (series.length === 0) return refuse("a week with no series is no gameweek (spec/16 Weeks in the LEC)");
  if (now < deadline) return "open";
  return series.every((s) => seriesFinal(s, now, afterMs)) ? "final" : "live";
}

/** spec/11 Final: a correction counts until the week is final; after that its points never move. */
export function afterCorrection(weekIsFinal: boolean, stored: number, rescored: number): number {
  return weekIsFinal ? stored : rescored;
}
