// A Flol player's and coach's points for a game, a series and a week, written from the spec alone
// (SPEC.md, spec/01-16, docs/decisions.md, docs/data-model.md). Nothing here was read from the
// project's code or tests, nor from the `scoring` block of data/<region>/season-2027.json.
//
// Flol's spec has no numbered IDs, so each rule is cited as file + section, such as
// "spec/05 The player table".
//
// Error("silent: ...")   a case the spec doesn't settle.
// Error("not final: ...") settled data hasn't landed: the series stays provisional (spec/11 Final).
// Error("bad input: ...") something no real game or legal squad can hold.

export function silent(what: string): never {
  throw new Error("silent: " + what);
}
function notFinal(what: string): never {
  throw new Error("not final: " + what);
}
function bad(what: string): never {
  throw new Error("bad input: " + what);
}
function count(n: number, what: string): number {
  if (!Number.isInteger(n) || n < 0) bad(what + " must be a whole number, 0 or more");
  return n;
}
const sum = (ns: readonly number[]): number => ns.reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------------------------------------
// 1. The values. spec/05 The player table, The coach, The Captain: "Every value below is data".
// ---------------------------------------------------------------------------------------------

export type Role = "top" | "jungle" | "mid" | "bot" | "support";

export const TABLE = {
  // spec/05 The player table
  killsPerPoint: { top: 2, support: 2, jungle: 3, mid: 3, bot: 3 } as Record<Role, number>,
  killsMax: 3,
  assistsPerPoint: 5,
  assistsMax: 3,
  deathsPerPoint: { top: 3, jungle: 3, mid: 3, bot: 3, support: 4 } as Record<Role, number>,
  deathsMax: 3, // at most -3
  goldLead: 1,
  goldMarkSeconds: 15 * 60, // spec/11 Live: "read at 15:00, a scoring value held as data"
  soloKill: 1,
  firstBlood: 1,
  deathless: 1,
  quadra: 1,
  penta: 2,
  steal: 1,
  // spec/05 The coach
  firstTower: 1,
  mostDrakes: 1,
  mostBarons: 1,
  mostElders: 1,
  quickWin: 1,
  quickWinUnderSeconds: 25 * 60,
  seriesWin: 3,
  seriesLoss: -1,
  // spec/05 How it works
  bestGames: 2,
  // spec/05 The Captain; spec/06 Buffs are data
  captain: 1.5,
  doubleCaptain: 2,
  coachTriple: 3,
  // spec/03 Free transfers
  hit: 6,
};
export type Table = typeof TABLE;

// ---------------------------------------------------------------------------------------------
// 2. A player's game
// ---------------------------------------------------------------------------------------------

export type PlayerGame = {
  /** The role he PLAYED in this game, not his listed one (spec/05 The player table, 14 Nov). */
  role: Role;
  kills: number;
  deaths: number;
  assists: number;
  /** His gold minus his same-role opponent's at the mark; null when there is no reading. */
  goldDiffAtMark: number | null;
  /** Kills with no assist; null until Leaguepedia has them. */
  soloKills: number | null;
  /** He got the first blood KILL (an assist on it is false); null when it can't be told. */
  firstBloodKill: boolean | null;
  quadras: number;
  pentas: number;
  /** Riot's count of objectives stolen; null until Leaguepedia has it. */
  steals: number | null;
  /** His team won. Null only while the game is in play. */
  won: boolean | null;
  /** Length, or time played so far while in play. */
  seconds: number;
};

export type PlayerLines = {
  kills: number;
  assists: number;
  deaths: number;
  goldLead: number;
  soloKills: number;
  firstBlood: number;
  deathless: number;
  multikill: number;
  steals: number;
};

// spec/05 The player table: "+1 per 2 kills for tops and supports, +1 per 3 for junglers, mids and
// bots; at most +3"; "Per 2 and the like round down".
export function killPoints(kills: number, role: Role, t: Table = TABLE): number {
  return Math.min(t.killsMax, Math.floor(count(kills, "kills") / t.killsPerPoint[role]));
}

// spec/05 The player table: "+1 per 5; at most +3", every role.
export function assistPoints(assists: number, t: Table = TABLE): number {
  return Math.min(t.assistsMax, Math.floor(count(assists, "assists") / t.assistsPerPoint));
}

// spec/05 The player table: "-1 per 3 deaths, -1 per 4 for supports; at most -3". The count of
// threes rounds down, so 2 deaths cost nothing and 5 cost 1.
export function deathPoints(deaths: number, role: Role, t: Table = TABLE): number {
  const lost = Math.min(t.deathsMax, Math.floor(count(deaths, "deaths") / t.deathsPerPoint[role]));
  return lost === 0 ? 0 : -lost;
}

// spec/05 The player table: "+1 if ahead of the lane opponent; level scores 0", and "A game that
// ends before 15 minutes has no gold reading, so every player on the winning team gets the gold
// lead's +1" (8 Dec). A game of exactly 15:00 did not end before the mark, so it has a reading.
export function goldLeadPoints(
  g: Pick<PlayerGame, "goldDiffAtMark" | "won" | "seconds">,
  t: Table = TABLE,
): number {
  if (g.seconds < t.goldMarkSeconds) return g.won ? t.goldLead : 0;
  if (g.goldDiffAtMark === null)
    silent("a finished game of 15 minutes or more whose settled stats have no gold reading at 15");
  return g.goldDiffAtMark > 0 ? t.goldLead : 0;
}

// spec/05 The player table: "+1 each: a kill with no assist". No cap is given, so none.
export function soloKillPoints(soloKills: number, t: Table = TABLE): number {
  return count(soloKills, "solo kills") * t.soloKill;
}

// spec/05 The player table: "+1, the killer only".
export function firstBloodPoints(gotTheKill: boolean, t: Table = TABLE): number {
  return gotTheKill ? t.firstBlood : 0;
}

// spec/05 The player table: "Deathless game +1".
export function deathlessPoints(deaths: number, t: Table = TABLE): number {
  return count(deaths, "deaths") === 0 ? t.deathless : 0;
}

// spec/05 The player table: "quadra +1, penta +2, the biggest only; a triple scores 0". So two
// quadras in one game are +1, and a quadra and a penta are +2.
export function multikillPoints(quadras: number, pentas: number, t: Table = TABLE): number {
  if (count(pentas, "pentas") > 0) return t.penta;
  return count(quadras, "quadras") > 0 ? t.quadra : 0;
}

// spec/05 The player table: "+1 per objective stolen, any monster", each Void Grub, drake, Herald,
// Baron or Atakhan alike (8 Dec). No cap is given, so none.
export function stealPoints(steals: number, t: Table = TABLE): number {
  return count(steals, "steals") * t.steal;
}

/** A settled game, line by line. No win, playing, role quest, CS, vision or quick-win line for a
 *  player (spec/05 The player table, 12 and 13 Nov). */
export function playerGameLines(g: PlayerGame, t: Table = TABLE): PlayerLines {
  // spec/11 Final: "If the settled data isn't in by then, the series stays provisional".
  if (g.won === null) notFinal("the game is still in play");
  if (g.soloKills === null || g.steals === null) notFinal("solo kills or steals are missing");
  if (g.firstBloodKill === null) notFinal("first blood is missing");
  return {
    kills: killPoints(g.kills, g.role, t),
    assists: assistPoints(g.assists, t),
    deaths: deathPoints(g.deaths, g.role, t),
    goldLead: goldLeadPoints(g, t),
    soloKills: soloKillPoints(g.soloKills, t),
    firstBlood: firstBloodPoints(g.firstBloodKill, t),
    deathless: deathlessPoints(g.deaths, t),
    multikill: multikillPoints(g.quadras, g.pentas, t),
    steals: stealPoints(g.steals, t),
  };
}

/** The same game off the live feed (spec/11 Live). Provisional. */
export function livePlayerGameLines(g: PlayerGame, t: Table = TABLE): PlayerLines {
  const over = g.won !== null;
  let goldLead = 0;
  if (g.seconds >= t.goldMarkSeconds) {
    // "A player with no same-role opponent in the feed shows 0 for gold lead" (18 Nov).
    goldLead = g.goldDiffAtMark !== null && g.goldDiffAtMark > 0 ? t.goldLead : 0;
  } else if (over) {
    goldLead = g.won ? t.goldLead : 0; // spec/05, a game that ends before the mark
  }
  return {
    kills: killPoints(g.kills, g.role, t),
    assists: assistPoints(g.assists, t),
    deaths: deathPoints(g.deaths, g.role, t),
    goldLead,
    soloKills: 0, // "Solo kills and steals are added when the series is final"
    firstBlood: firstBloodPoints(g.firstBloodKill === true, t), // waits when the feed can't tell
    deathless: over ? deathlessPoints(g.deaths, t) : 0, // "added when the game ends, never while live"
    multikill: multikillPoints(g.quadras, g.pentas, t),
    steals: 0,
  };
}

export function linesTotal(lines: PlayerLines | CoachLines): number {
  return sum(Object.values(lines));
}
/** Can be below 0: the spec sets no floor on a game. */
export function playerGamePoints(g: PlayerGame, t: Table = TABLE): number {
  return linesTotal(playerGameLines(g, t));
}
export function livePlayerGamePoints(g: PlayerGame, t: Table = TABLE): number {
  return linesTotal(livePlayerGameLines(g, t));
}

// ---------------------------------------------------------------------------------------------
// 3. A coach's game: the team's play (spec/01 The coach, spec/05 The coach)
// ---------------------------------------------------------------------------------------------

export type Objectives = {
  /** Elemental drakes only; Elders are counted apart. */
  drakes: number;
  elders: number;
  barons: number;
};
export type CoachGame = {
  firstTower: boolean;
  own: Objectives;
  opponent: Objectives;
  /** Null while the game is in play. */
  won: boolean | null;
  seconds: number;
};
export type CoachLines = {
  firstTower: number;
  mostDrakes: number;
  mostBarons: number;
  mostElders: number;
  quickWin: number;
};

// spec/05 The coach: "Most means more than the opponent; on a tie nobody scores" (13 Nov).
export function hasMost(own: number, opponent: number): boolean {
  return count(own, "own objectives") > count(opponent, "opponent's objectives");
}

/** Most drakes. The spec never says whether an Elder is also a drake, so a game that turns on it
 *  is refused; every other game has one answer. */
export function hasMostDrakes(own: Objectives, opponent: Objectives): boolean {
  const without = hasMost(own.drakes, opponent.drakes);
  const withElders = hasMost(own.drakes + own.elders, opponent.drakes + opponent.elders);
  if (without !== withElders) silent("whether an Elder counts as a drake for Most drakes");
  return without;
}

// spec/05 The coach: "+1: a game won in under 25 minutes". Exactly 25:00 is not under.
export function quickWinPoints(won: boolean | null, seconds: number, t: Table = TABLE): number {
  return won === true && seconds < t.quickWinUnderSeconds ? t.quickWin : 0;
}

/** One game. Works for a settled game and for a live reading: the feed carries the coach's team
 *  objectives (spec/11 Live), and the quick win needs the game won. No point for a game won
 *  (spec/05 The coach, 13 Nov). */
export function coachGameLines(g: CoachGame, t: Table = TABLE): CoachLines {
  return {
    firstTower: g.firstTower ? t.firstTower : 0,
    mostDrakes: hasMostDrakes(g.own, g.opponent) ? t.mostDrakes : 0,
    mostBarons: hasMost(g.own.barons, g.opponent.barons) ? t.mostBarons : 0,
    mostElders: hasMost(g.own.elders, g.opponent.elders) ? t.mostElders : 0,
    quickWin: quickWinPoints(g.won, g.seconds, t),
  };
}
export function coachGamePoints(g: CoachGame, t: Table = TABLE): number {
  return linesTotal(coachGameLines(g, t));
}

// ---------------------------------------------------------------------------------------------
// 4. A series
// ---------------------------------------------------------------------------------------------

/** spec/05 How it works: "a series scores a player's best 2 games". The same for a best of 3 and a
 *  best of 5 (spec/12 Fixture difficulty: "a Bo5 still scores its best 2 games"). One game played
 *  scores that one; two score both, a minus included; none score 0. */
export function bestGamesPoints(gamePoints: readonly number[], t: Table = TABLE): number {
  return sum([...gamePoints].sort((a, b) => b - a).slice(0, t.bestGames));
}

/** Which games counted, by index (spec/12 The player card, This week; Series page, the dropped game
 *  struck through). A tie at the cut changes no total, but the spec doesn't say which game drops. */
export function countedGameIndexes(gamePoints: readonly number[], t: Table = TABLE): number[] {
  const order = gamePoints.map((points, i) => ({ points, i })).sort((a, b) => b.points - a.points);
  if (order.length > t.bestGames && order[t.bestGames - 1].points === order[t.bestGames].points)
    silent("which game is shown as dropped when two games tie for the last counted place");
  return order
    .slice(0, t.bestGames)
    .map((g) => g.i)
    .sort((a, b) => a - b);
}

/** spec/11 Final: "A remade game replaces the one it remakes: only the remake counts" (8 Dec).
 *  `replaces` is the id of the game this one remakes. A remake can itself be remade. */
export function gamesThatCount<G extends { id: string; replaces?: string; abandoned?: boolean }>(
  games: readonly G[],
): G[] {
  const replaced = new Set(games.map((g) => g.replaces).filter((id) => id !== undefined));
  const left = games.filter((g) => !replaced.has(g.id));
  if (left.some((g) => g.abandoned))
    silent("a game stopped to be remade whose remake hasn't been played");
  return left;
}

export type SeriesOutcome = "won" | "lost" | "inPlay";

/** Who has the series, from games won. 2027 has best of 3 and best of 5 only (spec/16 The LEC,
 *  SPEC.md Glossary: "One fixture between two teams, a Bo3 or Bo5"). */
export function seriesOutcome(bestOf: number, won: number, lost: number): SeriesOutcome {
  if (bestOf === 1) silent("a one-game series: the best-2 rule rests on there being none");
  if (bestOf % 2 === 0) silent("a series that can be drawn");
  const need = (bestOf + 1) / 2;
  if (count(won, "games won") > need || count(lost, "games lost") > need || (won === need && lost === need))
    bad("games won and lost don't fit the series' length");
  return won === need ? "won" : lost === need ? "lost" : "inPlay";
}

/** How a series ended.
 *  - played: by its games.
 *  - forfeit: given with no game played (spec/05 The coach).
 *  - the rest are cases the spec never mentions. */
export type SeriesEnding = "played" | "forfeit" | "forfeitAfterGames" | "bothForfeit" | "noResult";

function checkEnding(ending: SeriesEnding, games: number): void {
  if (ending === "forfeitAfterGames")
    silent("a series, or a game of it, forfeited after a game was played");
  if (ending === "bothForfeit") silent("a series both teams forfeit");
  if (ending === "noResult") silent("a series called off with no winner");
  // "A forfeited series has no games."
  if (ending === "forfeit" && games > 0)
    silent("a series, or a game of it, forfeited after a game was played");
}

/** A player's series: his best 2 games. In a forfeit he "played no game" and scores nothing
 *  (spec/05 The coach, 8 Dec). `gamePoints` holds only the games he played, in whatever role. */
export function playerSeriesPoints(
  gamePoints: readonly number[],
  ending: SeriesEnding = "played",
  t: Table = TABLE,
): number {
  checkEnding(ending, gamePoints.length);
  return bestGamesPoints(gamePoints, t);
}

// spec/05 The coach: "+3 if the team wins the series and -1 if it loses" (13 Nov), forfeits too
// (8 Dec). Nothing until the series is decided.
export function seriesResultPoints(outcome: SeriesOutcome, t: Table = TABLE): number {
  return outcome === "won" ? t.seriesWin : outcome === "lost" ? t.seriesLoss : 0;
}

/** A coach's series: the best 2 games plus the series' result, on top of the best 2. Can be below 0. */
export function coachSeriesPoints(
  gamePoints: readonly number[],
  outcome: SeriesOutcome,
  ending: SeriesEnding = "played",
  t: Table = TABLE,
): number {
  checkEnding(ending, gamePoints.length);
  if (ending === "forfeit" && outcome === "inPlay") bad("a forfeit has a winner");
  return bestGamesPoints(gamePoints, t) + seriesResultPoints(outcome, t);
}

// ---------------------------------------------------------------------------------------------
// 5. A week
// ---------------------------------------------------------------------------------------------

/** The week a series counts in (spec/10 Gameweeks): the week it is PLAYED in, so a moved series
 *  counts in its new week; one before the season's first deadline counts for nobody (null).
 *  `weekStarts` are the league weeks' starts on the competition's own clock, in order; the series'
 *  games are given by their start times. A forfeit has the start the admin entered
 *  (docs/data-model.md, `series`). */
export function weekOfSeries(
  gameStarts: readonly number[],
  weekStarts: readonly { week: number; startsAt: number }[],
  firstDeadline: number,
): number | null {
  if (gameStarts.length === 0) bad("a series needs a start");
  const weekAt = (at: number): number | null => {
    let found: number | null = null;
    for (const w of weekStarts) if (w.startsAt <= at) found = w.week;
    return found;
  };
  const weeks = new Set(gameStarts.map(weekAt));
  if (weeks.size > 1) silent("a series whose games are played in two different weeks");
  if (Math.min(...gameStarts) < firstDeadline) return null;
  return weekAt(gameStarts[0]);
}

/** spec/10 Gameweeks and Knockouts: every series in the week counts, each scoring its best 2 games,
 *  in regular and knockout weeks alike (8 Dec). A team with no series scores its coach 0
 *  (spec/01 The coach). Never the best 2 of the whole week. */
export function weekPoints(seriesPoints: readonly number[]): number {
  return sum(seriesPoints);
}

/** spec/01 Auto-subs: "plays no game in the gameweek". A forfeited series and a game that was
 *  remade without him are no game (spec/05 The coach; spec/11 Final). */
export function playedInWeek(countedGamesPerSeries: readonly number[]): boolean {
  return countedGamesPerSeries.some((n) => count(n, "games") > 0);
}

/** spec/11 Final: a correction counts until the week is final; after that its points never move. */
export function pointsAfterCorrection(before: number, corrected: number, weekIsFinal: boolean): number {
  return weekIsFinal ? before : corrected;
}

// ---------------------------------------------------------------------------------------------
// 6. The Captain and the buffs
// ---------------------------------------------------------------------------------------------

/** The effects the code offers (spec/06 Buffs are data). 2027 plays the first three; the last two
 *  are kept, unused. */
export type BuffEffect = "doubleCaptain" | "freeTransfers" | "limitless" | "coachTriple" | "benchScores";

/** spec/05 The Captain: taken once, on the week's points, not on each series (8 Dec); rounded down,
 *  and "a minus rounds towards zero: a -3 becomes -4" (14 Nov). */
export function multiplied(weekTotal: number, multiplier: number): number {
  // To a thousandth first, so a multiplier such as 1.1 can't lose a point to binary fractions.
  const exact = Math.round(weekTotal * multiplier * 1000) / 1000;
  const whole = Math.trunc(exact);
  return whole === 0 ? 0 : whole;
}

/** What each Captain scores by (spec/06 The buffs: both ×2, not ×1.5, under Double Captain). */
export function captainMultiplier(buff: BuffEffect | null, t: Table = TABLE): number {
  return buff === "doubleCaptain" ? t.doubleCaptain : t.captain;
}

// ---------------------------------------------------------------------------------------------
// 7. A manager's week: auto-subs, Captain, buff and hits
// ---------------------------------------------------------------------------------------------

export type Slot = Role | "flex";
/** `role` is his LISTED role, which places him (spec/01 Roles); `points` his week before any
 *  multiplier. */
export type Pick = { id: string; role: Role; points: number; played: boolean };
export type Squad = {
  starters: Record<Slot, Pick>;
  coachPoints: number;
  /** Bench 1, then bench 2. */
  bench: Pick[];
  captainId: string;
  secondCaptainId?: string;
};

const SLOTS: Slot[] = ["top", "jungle", "mid", "bot", "support", "flex"];

/** spec/01 Auto-subs: each bench player who played, in bench order, takes the first open slot he
 *  fits, his own role before the flex. A slot is open when its starter played no game. There is no
 *  bench coach. Done once the week is final (spec/10 Gameweeks, 9 Dec). */
export function afterAutoSubs(squad: Squad): Record<Slot, Pick> {
  const field = { ...squad.starters };
  const open = new Set<Slot>(SLOTS.filter((s) => !squad.starters[s].played));
  for (const sub of squad.bench) {
    if (!sub.played) continue;
    const slot: Slot | null = open.has(sub.role) ? sub.role : open.has("flex") ? "flex" : null;
    if (slot === null) continue;
    field[slot] = sub;
    open.delete(slot);
  }
  return field;
}

/** The hits still standing (spec/06 Remake, Limitless): Remake drops the week's -6s, those confirmed
 *  before it too; a -6 confirmed before Limitless stays. `paidTransfers` are the transfers beyond the
 *  free ones, made outside Remake or Limitless. */
export function hitPoints(paidTransfers: number, buff: BuffEffect | null, t: Table = TABLE): number {
  const paid = buff === "freeTransfers" ? 0 : count(paidTransfers, "paid transfers");
  return paid === 0 ? 0 : -paid * t.hit;
}

export type ManagerWeek = {
  /** What the Captain or Captains brought in, multiplier included (spec/08 Tables). */
  captainPoints: number;
  coachPoints: number;
  hits: number;
  /** After hits. */
  total: number;
};

/** A final week. At most one buff a week (spec/06 Buffs are data), so `buff` is one or none. */
export function managerWeek(
  squad: Squad,
  paidTransfers: number,
  buff: BuffEffect | null,
  t: Table = TABLE,
): ManagerWeek {
  const starters = SLOTS.map((s) => squad.starters[s]);
  // spec/04 The armband: from the six starting players, never the coach, never the bench.
  const armbands = [squad.captainId];
  if (buff === "doubleCaptain") {
    if (squad.secondCaptainId === undefined || squad.secondCaptainId === squad.captainId)
      bad("Double Captain needs a second Captain");
    armbands.push(squad.secondCaptainId);
  }
  for (const id of armbands) if (!starters.some((p) => p.id === id)) bad("a Captain must be a starter");

  const field = Object.values(afterAutoSubs(squad));
  // spec/06 Buffs are data: "the bench scores too (FPL's Bench Boost)", kept in the code, unused.
  const scoring =
    buff === "benchScores" ? [...starters, ...squad.bench] : field;

  // spec/04: "If the Captain plays no game in the gameweek, nobody takes the multiplier", so the
  // auto-sub in his slot scores once. spec/06: the same for either Captain under Double Captain.
  const by = captainMultiplier(buff, t);
  let captainPoints = 0;
  let others = 0;
  for (const p of scoring) {
    if (!p.played) continue;
    if (armbands.includes(p.id)) captainPoints += multiplied(p.points, by);
    else others += p.points;
  }
  // spec/06: "the coach scores ×3 for one gameweek", kept in the code, unused in 2027.
  const coachPoints =
    buff === "coachTriple" ? multiplied(squad.coachPoints, t.coachTriple) : squad.coachPoints;
  const hits = hitPoints(paidTransfers, buff, t);
  return { captainPoints, coachPoints, hits, total: captainPoints + others + coachPoints + hits };
}
